#include "runtime/mrubyc_runtime.h"

#include <mrubyc.h>

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstring>

#include "control/dsp_command.h"
#include "audio/dsp_engine.h"

namespace {

constexpr std::size_t kVmHeapBytes = 256 * 1024;

alignas(8) std::uint8_t vm_heap[kVmHeapBytes]
    __attribute__((section(".sdram_bss")));

ControlTransaction* active_transaction = nullptr;

std::size_t copy_text(char* destination, std::size_t capacity,
                      const char* source, std::size_t bytes) {
  if (capacity == 0) return 0;

  const std::size_t copied =
      source == nullptr ? 0 : std::min(bytes, capacity - 1);
  if (copied != 0) {
    std::memcpy(destination, source, copied);
  }
  destination[copied] = '\0';
  return copied;
}

bool contains(const char* text, const char* needle) {
  return text != nullptr && needle != nullptr &&
         std::strstr(text, needle) != nullptr;
}

}  // namespace

extern "C" {

void mrbc_hal_init(void) {}
void mrbc_hal_enable_irq(void) {}
void mrbc_hal_disable_irq(void) {}
void mrbc_hal_idle_cpu(void) {}

int mrbc_hal_write(int, const void*, int bytes) { return bytes; }
int mrbc_hal_flush(int) { return 0; }

void mrbc_hal_abort(const char*) {
  while (true) {
  }
}

void partch_seed3_set_transaction(void* transaction) {
  active_transaction = static_cast<ControlTransaction*>(transaction);
}

void partch_seed3_clear_transaction(void) { active_transaction = nullptr; }

int partch_seed3_stage_parameter(std::uint8_t parameter, float value) {
  if (active_transaction == nullptr) return 0;

  const DspCommand command{
      DspCommandType::SetParameter,
      DspState::kOscillatorNodeId,
      static_cast<DspParameter>(parameter),
      value,
  };
  return active_transaction->stage(command) ? 1 : 0;
}

void mrbc_partch_seed3_init(mrbc_vm*);
void partch_seed3_binding_begin(void* transaction);
void partch_seed3_binding_end(void);

}  // extern "C"

void MrubycRuntime::initialize() {
  if (initialized_) return;

  mrbc_init(vm_heap, sizeof(vm_heap));
  mrbc_partch_seed3_init(nullptr);
  initialized_ = true;
}

BytecodeEvalResult MrubycRuntime::evaluate(BytecodeView bytecode,
                                            EvaluationMode mode) {
  if (evaluating_) {
    return {BytecodeEvalStatus::Busy, "BusyError", "runtime is already evaluating"};
  }

  const BytecodeEvalResult validation = validate_bytecode(bytecode);
  if (validation.status != BytecodeEvalStatus::Ok) return validation;

  if (mode != EvaluationMode::Shadow) {
    return {BytecodeEvalStatus::RuntimeError, "ModeError",
            "unsupported bytecode evaluation mode"};
  }

  evaluating_ = true;
  error_class_[0] = '\0';
  error_message_[0] = '\0';
  transaction_.discard();

  initialize();

  partch_seed3_binding_begin(&transaction_);

  mrbc_tcb* tcb = mrbc_tcb_new(
      MAX_REGS_SIZE, static_cast<MrbcTaskState>(MRBC_TASK_DEFAULT_STATE),
      MRBC_TASK_DEFAULT_PRIORITY);
  if (tcb == nullptr) {
    partch_seed3_binding_end();
    evaluating_ = false;
    transaction_.discard();
    return {BytecodeEvalStatus::LoadError, "LoadError",
            "could not allocate mruby/c task"};
  }

  if (mrbc_create_task(bytecode.data, tcb) == nullptr) {
    mrbc_raw_free(tcb);
    partch_seed3_binding_end();
    evaluating_ = false;
    transaction_.discard();
    return {BytecodeEvalStatus::LoadError, "LoadError",
            "could not load RITE bytecode"};
  }

  mrbc_set_task_name(tcb, "seed3-eval");
  tcb->state = TASKSTATE_RUNNING;
  const int vm_status = mrbc_vm_run(&tcb->vm);

  if (vm_status != 1 && mrbc_israised(&tcb->vm)) {
    const mrbc_exception* exception = tcb->vm.exception.exception;
    const char* class_name =
        exception != nullptr && exception->cls != nullptr
            ? mrbc_symid_to_str(exception->cls->sym_id)
            : "RuntimeError";
    const char* message = exception != nullptr
                              ? reinterpret_cast<const char*>(exception->message)
                              : "mruby/c evaluation failed";
    const std::size_t message_bytes =
        exception != nullptr ? exception->message_size : 25;
    copy_text(error_class_, sizeof(error_class_), class_name,
              std::strlen(class_name));
    copy_text(error_message_, sizeof(error_message_), message, message_bytes);
  }

  mrbc_terminate_task(tcb);
  mrbc_delete_task(tcb);
  partch_seed3_binding_end();
  evaluating_ = false;

  if (vm_status != 1) {
    const BytecodeEvalStatus status =
        contains(error_message_, "too many DSP commands")
            ? BytecodeEvalStatus::TooManyCommands
            : BytecodeEvalStatus::RuntimeError;
    transaction_.discard();
    return {status, error_class_[0] != '\0' ? error_class_ : "RuntimeError",
            error_message_[0] != '\0' ? error_message_
                                       : "mruby/c evaluation failed"};
  }

  return {BytecodeEvalStatus::Ok, nullptr, nullptr};
}
