#include <mrubyc.h>

#include <math.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

extern void partch_seed3_set_transaction(void* transaction);
extern void partch_seed3_clear_transaction(void);
extern int partch_seed3_stage_parameter(uint8_t parameter, float value);

enum {
  PARTCH_PARAMETER_FREQUENCY = 0,
  PARTCH_PARAMETER_WAVEFORM = 1,
  PARTCH_PARAMETER_OUTPUT_ENABLED = 2,
};

static mrbc_class* osc_class;
static void* registered_osc;

static int
waveform_value(mrbc_value value, float* result)
{
  if (mrbc_type(value) != MRBC_TT_SYMBOL) return 0;

  const char* name = mrbc_symid_to_str(mrbc_symbol(value));
  if (strcmp(name, "sine") == 0) {
    *result = 0.0f;
  } else if (strcmp(name, "saw") == 0) {
    *result = 1.0f;
  } else if (strcmp(name, "square") == 0) {
    *result = 2.0f;
  } else if (strcmp(name, "triangle") == 0) {
    *result = 3.0f;
  } else {
    return 0;
  }
  return 1;
}

static int
frequency_value(mrbc_value value, float* result)
{
  if (mrbc_type(value) == MRBC_TT_INTEGER) {
    *result = (float)mrbc_integer(value);
  } else if (mrbc_type(value) == MRBC_TT_FLOAT) {
    *result = (float)mrbc_float(value);
  } else {
    return 0;
  }

  return isfinite(*result) && *result >= 20.0f && *result <= 20000.0f;
}

static int
stage_or_raise(mrbc_vm* vm, uint8_t parameter, float value)
{
  if (partch_seed3_stage_parameter(parameter, value)) return 1;
  mrbc_raise(vm, MRBC_CLASS(ArgumentError), "too many DSP commands");
  return 0;
}

static void
c_osc_initialize(mrbc_vm* vm, mrbc_value v[], int argc)
{
  if (argc != 1) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError),
               "Osc.new requires exactly one waveform");
    return;
  }

  float waveform;
  if (!waveform_value(v[1], &waveform)) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError), "unsupported waveform");
    return;
  }

  MRBC_KW_ARG(freq);
  if (!MRBC_KW_END()) {
    MRBC_KW_DELETE(freq);
    return;
  }

  float frequency = 440.0f;
  if (MRBC_KW_ISVALID(freq) && !frequency_value(freq, &frequency)) {
    MRBC_KW_DELETE(freq);
    mrbc_raise(vm, MRBC_CLASS(ArgumentError), "frequency is out of range");
    return;
  }
  MRBC_KW_DELETE(freq);

  if (registered_osc != NULL && registered_osc != (void*)v[0].obj) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError),
               "only one Osc instance is supported");
    return;
  }

  if (!stage_or_raise(vm, PARTCH_PARAMETER_FREQUENCY, frequency) ||
      !stage_or_raise(vm, PARTCH_PARAMETER_WAVEFORM, waveform)) {
    return;
  }

  mrbc_value frequency_value_obj = mrbc_float_value(vm, frequency);
  mrbc_value waveform_value_obj = mrbc_float_value(vm, waveform);
  mrbc_instance_setiv(&v[0], mrbc_str_to_symid("@frequency"),
                      &frequency_value_obj);
  mrbc_instance_setiv(&v[0], mrbc_str_to_symid("@waveform"),
                      &waveform_value_obj);
  registered_osc = (void*)v[0].obj;
  SET_NIL_RETURN();
}

static void
c_osc_freq_eq(mrbc_vm* vm, mrbc_value v[], int argc)
{
  if (argc != 1) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError), "frequency requires one value");
    return;
  }

  float frequency;
  if (!frequency_value(v[1], &frequency)) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError), "frequency is out of range");
    return;
  }
  if (!stage_or_raise(vm, PARTCH_PARAMETER_FREQUENCY, frequency)) return;

  mrbc_value frequency_value_obj = mrbc_float_value(vm, frequency);
  mrbc_instance_setiv(&v[0], mrbc_str_to_symid("@frequency"),
                      &frequency_value_obj);
  SET_RETURN(v[1]);
}

static void
c_osc_waveform_eq(mrbc_vm* vm, mrbc_value v[], int argc)
{
  if (argc != 1) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError), "waveform requires one value");
    return;
  }

  float waveform;
  if (!waveform_value(v[1], &waveform)) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError), "unsupported waveform");
    return;
  }
  if (!stage_or_raise(vm, PARTCH_PARAMETER_WAVEFORM, waveform)) return;

  mrbc_value waveform_value_obj = mrbc_float_value(vm, waveform);
  mrbc_instance_setiv(&v[0], mrbc_str_to_symid("@waveform"),
                      &waveform_value_obj);
  SET_RETURN(v[1]);
}

static void
c_partch_output(mrbc_vm* vm, mrbc_value v[], int argc)
{
  if (argc != 1 || mrbc_type(v[1]) != MRBC_TT_OBJECT ||
      v[1].obj != registered_osc ||
      v[1].instance->cls != osc_class) {
    mrbc_raise(vm, MRBC_CLASS(ArgumentError),
               "Partch.output accepts the registered Osc only");
    return;
  }

  mrbc_value frequency =
      mrbc_instance_getiv(&v[1], mrbc_str_to_symid("@frequency"));
  mrbc_value waveform =
      mrbc_instance_getiv(&v[1], mrbc_str_to_symid("@waveform"));
  float frequency_float;
  const int frequency_ok = frequency_value(frequency, &frequency_float);
  const int waveform_ok = waveform.tt == MRBC_TT_FLOAT &&
                          waveform.d >= 0.0 && waveform.d <= 3.0 &&
                          floor(waveform.d) == waveform.d;
  if (!frequency_ok || !waveform_ok) {
    mrbc_decref(&frequency);
    mrbc_decref(&waveform);
    mrbc_raise(vm, MRBC_CLASS(RuntimeError), "Osc state is invalid");
    return;
  }

  if (!stage_or_raise(vm, PARTCH_PARAMETER_FREQUENCY, frequency_float) ||
      !stage_or_raise(vm, PARTCH_PARAMETER_WAVEFORM, (float)waveform.d) ||
      !stage_or_raise(vm, PARTCH_PARAMETER_OUTPUT_ENABLED, 1.0f)) {
    mrbc_decref(&frequency);
    mrbc_decref(&waveform);
    return;
  }

  mrbc_decref(&frequency);
  mrbc_decref(&waveform);
  SET_TRUE_RETURN();
}

void
mrbc_partch_seed3_init(mrbc_vm* vm)
{
  if (osc_class != NULL) return;

  osc_class = mrbc_define_class(vm, "Osc", mrbc_class_object);
  mrbc_define_method(vm, osc_class, "initialize", c_osc_initialize);
  mrbc_define_method(vm, osc_class, "freq=", c_osc_freq_eq);
  mrbc_define_method(vm, osc_class, "waveform=", c_osc_waveform_eq);

  mrbc_class* partch_module = mrbc_define_module(vm, "Partch");
  mrbc_define_method(vm, partch_module, "output", c_partch_output);
}

void
partch_seed3_binding_begin(void* transaction)
{
  registered_osc = NULL;
  partch_seed3_set_transaction(transaction);
}

void
partch_seed3_binding_end(void)
{
  partch_seed3_clear_transaction();
  registered_osc = NULL;
}
