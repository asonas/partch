#include "voice_allocator.h"

#include <cstdio>
#include <cstdlib>

namespace {

int failures = 0;

void expect_eq(int actual, int expected, const char* label) {
  if (actual != expected) {
    std::fprintf(stderr, "FAIL %s: expected %d, got %d\n", label, expected, actual);
    ++failures;
  }
}

using Allocator = partch::chord::VoiceAllocator<3>;

// 和音の各音が別々のボイスに割り当たらないと、和音が欠ける。
void assigns_distinct_voices_to_a_chord() {
  Allocator allocator;
  expect_eq(allocator.note_on(60), 0, "C");
  expect_eq(allocator.note_on(64), 1, "E");
  expect_eq(allocator.note_on(67), 2, "G");
}

// ボイスが足りないときは最も古い音を奪い、新しいコードを優先する。
void steals_the_oldest_voice_when_full() {
  Allocator allocator;
  allocator.note_on(60);
  allocator.note_on(64);
  allocator.note_on(67);
  expect_eq(allocator.note_on(71), 0, "steal oldest");
  expect_eq(allocator.note_off(60), Allocator::kNoVoice, "stolen note is gone");
}

// 奪われた後の古いNoteOffが、新しい音を止めてはいけない。
void note_off_releases_only_the_matching_note() {
  Allocator allocator;
  allocator.note_on(60);
  allocator.note_on(64);
  expect_eq(allocator.note_off(64), 1, "release E");
  expect_eq(allocator.note_off(64), Allocator::kNoVoice, "double release");
  expect_eq(allocator.active(0), true, "C still sounding");
}

// コードを押し直したとき、同じノートは同じボイスで再トリガーする（同じ音が二重に鳴らない）。
void retriggers_the_same_note_on_the_same_voice() {
  Allocator allocator;
  allocator.note_on(60);
  allocator.note_on(64);
  expect_eq(allocator.note_on(60), 0, "retrigger C");
}

// 空きボイスは、鳴り始めが最も古いものから再利用する（直前に鳴らした音の余韻を残しやすい）。
void reuses_the_oldest_free_voice() {
  Allocator allocator;
  allocator.note_on(60);
  allocator.note_on(64);
  allocator.note_on(67);
  allocator.note_off(64);
  allocator.note_off(60);
  expect_eq(allocator.note_on(72), 0, "reuse C's voice first");
}

}  // namespace

int main() {
  assigns_distinct_voices_to_a_chord();
  steals_the_oldest_voice_when_full();
  note_off_releases_only_the_matching_note();
  retriggers_the_same_note_on_the_same_voice();
  reuses_the_oldest_free_voice();
  if (failures == 0) std::puts("voice_allocator_test: OK");
  return failures == 0 ? EXIT_SUCCESS : EXIT_FAILURE;
}
