#include "runtime/picoruby_runtime.h"

#include <mruby.h>
#include <mruby/compile.h>
#include <mruby/error.h>
#include <mruby/internal.h>
#include <mruby/string.h>

#include <algorithm>
#include <cstring>

#include "estalloc_mruby.h"

#include "../../build/boot_rb.inc"

namespace {
constexpr std::size_t kVmHeapSize = 256 * 1024;

alignas(8) static unsigned char vm_heap[kVmHeapSize]
    __attribute__((section(".bss")));

struct LoadInput {
  const char* source;
  std::size_t bytes;
  mrb_ccontext* context;
};

mrb_value load_source(mrb_state* mrb, void* userdata) {
  auto* input = static_cast<LoadInput*>(userdata);
  return mrb_load_nstring_cxt(mrb, input->source, input->bytes,
                              input->context);
}

std::size_t copy_text(char* destination, std::size_t capacity,
                      const char* source, std::size_t bytes) {
  if (capacity == 0) {
    return 0;
  }
  const std::size_t copied = std::min(bytes, capacity - 1);
  if (copied > 0) {
    std::memcpy(destination, source, copied);
  }
  destination[copied] = '\0';
  return copied;
}

std::size_t copy_mruby_string(mrb_value value, char* destination,
                              std::size_t capacity) {
  if (!mrb_string_p(value)) {
    return copy_text(destination, capacity, "", 0);
  }
  return copy_text(destination, capacity, RSTRING_PTR(value),
                  RSTRING_LEN(value));
}

bool contains(const char* text, const char* needle) {
  return text != nullptr && needle != nullptr && std::strstr(text, needle) != nullptr;
}
}  // namespace

bool PicoRubyRuntime::init() {
  if (mrb_ != nullptr) {
    return context_ != nullptr;
  }

  mrb_ = mrb_open_with_custom_alloc(vm_heap, sizeof(vm_heap));
  if (mrb_ == nullptr) {
    copy_text(error_class_, sizeof(error_class_), "RuntimeError", 12);
    copy_text(error_message_, sizeof(error_message_), "PicoRuby heap initialization failed", 35);
    return false;
  }

  context_ = mrb_ccontext_new(mrb_);
  if (context_ == nullptr) {
    copy_text(error_class_, sizeof(error_class_), "RuntimeError", 12);
    copy_text(error_message_, sizeof(error_message_), "PicoRuby compiler context allocation failed", 44);
    return false;
  }
  context_->keep_lv = TRUE;
  mrb_ccontext_filename(mrb_, context_, "(seed3-boot)");

  LoadInput input{reinterpret_cast<const char*>(partch_boot_rb),
                  partch_boot_rb_len, context_};
  mrb_bool error = FALSE;
  const mrb_value result = mrb_protect_error(mrb_, load_source, &input, &error);
  if (error || mrb_->exc != nullptr) {
    const mrb_value exception =
        error ? result : mrb_obj_value(mrb_->exc);
    copy_text(error_class_, sizeof(error_class_), mrb_obj_classname(mrb_, exception),
              std::strlen(mrb_obj_classname(mrb_, exception)));
    const mrb_value message = mrb_exc_mesg_get(mrb_, mrb_exc_ptr(exception));
    copy_mruby_string(message, error_message_, sizeof(error_message_));
    mrb_->exc = nullptr;
    return false;
  }
  return true;
}

EvalResult PicoRubyRuntime::eval(const char* source, std::size_t bytes) {
  EvalResult result{false, false, nullptr, nullptr, nullptr};
  value_text_[0] = '\0';
  error_class_[0] = '\0';
  error_message_[0] = '\0';

  if (mrb_ == nullptr || context_ == nullptr || source == nullptr) {
    copy_text(error_class_, sizeof(error_class_), "RuntimeError", 12);
    copy_text(error_message_, sizeof(error_message_), "PicoRuby is not initialized", 27);
    result.error_class = error_class_;
    result.error_message = error_message_;
    return result;
  }

  context_->parser_nerr = 0;
  LoadInput input{source, bytes, context_};
  mrb_bool error = FALSE;
  const mrb_value value = mrb_protect_error(mrb_, load_source, &input, &error);
  const bool parse_error = mrb_->exc != nullptr;
  if (error || parse_error) {
    const mrb_value exception =
        error ? value : mrb_obj_value(mrb_->exc);
    const char* class_name = mrb_obj_classname(mrb_, exception);
    copy_text(error_class_, sizeof(error_class_), class_name,
              std::strlen(class_name));
    copy_mruby_string(mrb_exc_mesg_get(mrb_, mrb_exc_ptr(exception)),
                      error_message_, sizeof(error_message_));
    result.incomplete = context_->parser_nerr != 0 &&
                        (contains(error_message_, "end") ||
                         contains(error_message_, "input"));
    mrb_->exc = nullptr;
    result.error_class = error_class_;
    result.error_message = error_message_;
    return result;
  }

  const mrb_value inspected = mrb_inspect(mrb_, value);
  copy_mruby_string(inspected, value_text_, sizeof(value_text_));
  result.success = true;
  result.value_text = value_text_;
  return result;
}
