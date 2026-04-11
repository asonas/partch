# mruby/c on RP2040 調査メモ

## メモリ要件

### ヒープ (mruby/c メモリプール)
- **公式サンプル (mrubyc-pico)**: 100KB (`HEAP_SIZE = 1024*100`)
- **PicoRuby/R2P2**: 初期 49KB、gems 読み込み後 78KB
- **最低**: 40KB (RubyConf 2019 発表)
- RP2040 は 264KB SRAM なので 100KB は確保可能

### スタック
- RP2040 のデフォルトスタック: 2KB (SCRATCH_Y リージョン、最大 4KB)
- mruby/c VM 実行にはスタックが多く必要 (`MAX_REGS_SIZE=110`)
- `PICO_STACK_SIZE=4096` で最大化

### アラインメント
- RP2040 (Cortex-M0+) は 32bit プロセッサ
- `vm_config.h` のデフォルトは `MRBC_REQUIRE_32BIT_ALIGNMENT` (正しい)

## ビルド手順

### autogen が必要
mruby/c は初回ビルド前に自動生成ファイルが必要:
```bash
cd lib/mrubyc && make autogen
```
`_autogen_builtin_symbol.h` 等が `src/` に生成される。

### mrbc コンパイラ
- Ruby → バイトコード変換に `mrbc` が必要
- `brew install mruby` で入る (mruby 3.4.0)
- **注意**: mruby の `mrbc` と mruby/c のバイトコード形式には互換性の問題がある可能性あり
- PicoRuby の `picorbc` のほうが mruby/c との互換性が高いかもしれない

### MRBC_NO_TIMER
- DMA IRQ とのタイマー IRQ 競合を避けるために `MRBC_NO_TIMER=1` を定義
- `hal_init()` が no-op になり、`hal_idle_cpu()` が `sleep_ms(1) + mrbc_tick()` になる

## 既知の問題

### mrbc_init_class() ハング (2026-04-11 調査中)
- `mrbc_init_class()` 内の `mrbc_run_mrblib(mrblib_bytecode)` で停止
- ヒープ 100KB + スタック 4KB でも再現
- 原因候補:
  1. mrblib バイトコードの互換性問題
  2. `mrbc_vm_run` の無限ループ (VM 実行が完了しない)
  3. メモリアロケータの問題

### RP2040 HAL 修正済み issue
- #270: `MRBC_NO_TIMER` 時のリンクエラー → 修正済み
- #271: hal.c の include 不足 → 修正済み

## 参考資料

- [mrubyc/mrubyc](https://github.com/mrubyc/mrubyc)
- [picoruby/mrubyc-pico](https://github.com/picoruby/mrubyc-pico) - 公式 RP2040 サンプル
- [picoruby/R2P2](https://github.com/picoruby/R2P2) - PicoRuby シェル
- [picoruby/picoruby](https://github.com/picoruby/picoruby)
- [RubyConf 2019: mruby/c on less than 64KB RAM](https://slide.rabbit-shocker.org/authors/hasumikin/RubyConf2019/)
- [RubyKaigi 2025: MicroRuby](https://slide.rabbit-shocker.org/authors/hasumikin/RubyKaigi2025/)
