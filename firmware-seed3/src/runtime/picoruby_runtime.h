#pragma once

#include <cstddef>

struct EvalResult {
  bool success;
  bool incomplete;
  const char* value_text;
  const char* error_class;
  const char* error_message;
};

class PicoRubyRuntime {
 public:
  PicoRubyRuntime() = default;

  bool init();
  EvalResult eval(const char* source, std::size_t bytes);

 private:
  struct mrb_state* mrb_ = nullptr;
  struct mrb_ccontext* context_ = nullptr;
  char value_text_[1024]{};
  char error_class_[128]{};
  char error_message_[1024]{};
};
