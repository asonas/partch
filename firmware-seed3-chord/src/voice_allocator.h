#pragma once

#include <array>
#include <cstddef>
#include <cstdint>

namespace partch::chord {

// ノート番号から発音ボイスを決める。空きボイスが無ければ最も古く鳴り始めたボイスを奪う。
// DSPに依存しないので、ホスト上でテストできる。
template <std::size_t VoiceCount>
class VoiceAllocator {
 public:
  static constexpr int kNoVoice = -1;

  // 割り当てたボイス番号を返す。同じノートが既に鳴っていれば、そのボイスを再トリガーする。
  int note_on(std::uint8_t note) {
    ++clock_;
    int index = find_active(note);
    if (index == kNoVoice) index = find_free();
    if (index == kNoVoice) index = find_oldest();
    slots_[index] = Slot{true, note, clock_};
    return index;
  }

  // 離したボイス番号を返す。該当ノートが鳴っていなければ kNoVoice。
  int note_off(std::uint8_t note) {
    const int index = find_active(note);
    if (index != kNoVoice) slots_[index].active = false;
    return index;
  }

  bool active(std::size_t index) const { return slots_[index].active; }
  std::uint8_t note(std::size_t index) const { return slots_[index].note; }

 private:
  struct Slot {
    bool active = false;
    std::uint8_t note = 0;
    std::uint32_t started_at = 0;
  };

  int find_active(std::uint8_t note) const {
    for (std::size_t i = 0; i < VoiceCount; ++i) {
      if (slots_[i].active && slots_[i].note == note) return static_cast<int>(i);
    }
    return kNoVoice;
  }

  // リリース中のボイスも空きとみなし、鳴り始めが最も古いものから使う。
  int find_free() const {
    int best = kNoVoice;
    for (std::size_t i = 0; i < VoiceCount; ++i) {
      if (slots_[i].active) continue;
      if (best == kNoVoice || slots_[i].started_at < slots_[best].started_at) {
        best = static_cast<int>(i);
      }
    }
    return best;
  }

  int find_oldest() const {
    int best = 0;
    for (std::size_t i = 1; i < VoiceCount; ++i) {
      if (slots_[i].started_at < slots_[best].started_at) best = static_cast<int>(i);
    }
    return best;
  }

  std::array<Slot, VoiceCount> slots_{};
  std::uint32_t clock_ = 0;
};

}  // namespace partch::chord
