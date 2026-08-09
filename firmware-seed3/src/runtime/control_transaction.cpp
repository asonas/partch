#include "runtime/control_transaction.h"

bool ControlTransaction::stage(const DspCommand& command) {
  if (staged_count_ == staged_.size()) {
    return false;
  }

  staged_[staged_count_] = command;
  ++staged_count_;
  return true;
}

bool ControlTransaction::commit_to(SpscCommandQueue<64>& queue) {
  if (queue.available() < staged_count_) {
    return false;
  }
  if (!queue.push_batch(staged_.data(), staged_count_)) {
    return false;
  }

  staged_count_ = 0;
  return true;
}

void ControlTransaction::discard() {
  staged_count_ = 0;
}
