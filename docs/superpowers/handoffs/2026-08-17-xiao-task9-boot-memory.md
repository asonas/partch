# XIAO RP2040 Task 9 起動診断とDFUメタデータの引き継ぎ

更新日: 2026-08-17

## 作業位置

対象worktreeは次のとおりです。

```text
/Users/asonas/ghq/github.com/asonas/partch/.worktrees/feature/seed3-firmware-design
branch: feature/seed3-firmware-design
```

Task 9のbettr Issueは`partch-seed3-xiao#9`です。Issueは`in_progress`のままで、今回の実機診断結果をコメントへ記録済みです。

このworktreeにはSeed3、XIAO、ドキュメント、`lib/picoruby` submoduleの未コミット変更が残っています。既存の変更をリセットせず、生成物を含めて現在の状態を次回の基線として扱います。

## 今回確認したこと

XIAO RP2040向けにmruby版R2P2をビルドし、mruby VM用ヒープを208 KiBへ拡張したUF2を書き込みました。コンパイル定義は`HEAP_SIZE=212992`、`HEAP_SIZE_KB=208`です。最新ELFでは`.bss.heap_pool`が`0x20005488`から`0x34000`バイト、`__StackBottom`が`0x20041000`です。

ホストテストはXIAO側が33 runs、118 assertions、失敗なしでした。ビルド成果物は次のUF2です。

```text
build/xiao/R2P2-PICORUBY-4.0.3-XIAO_RP2040-heap208-stage-log.uf2
sha256: 95001c93e06d4b7e691b9b73be0342a2c15879df55aa18c18b81aada6bad1820
```

このUF2は実機の`/Volumes/RPI-RP2`へ書き込み済みです。通常起動後にはCDCが3本列挙され、R2P2のコンソールはCDC0の`/dev/cu.usbmodem11301`です。CDC0だけを開き、端末問い合わせに対して`ESC[0n`と`ESC[1;80R`を返すと、起動時に`s`を送ってbootstrapをスキップし、R2P2のShell promptまで到達できました。

## 起動時の確定ログ

起動時は次の順で進みます。

```text
Initializing FLASH disk as the root volume...
Press 's' to skip running /etc/init.d/r2p2
Skip
Starting shell...
$>
```

通常の`/etc/init.d/r2p2`を実行した場合は、アプリ探索の途中で次のエラーが出ます。

```text
Error loading app: No more memory available @ /etc/dfu/meta_tmp.yml
```

この観測により、mruby VMの初期化自体は完了しています。`r2p2.rb`が`dfu`をrequireし、`DFU::BootManager.resolve`から`DFU::Meta.recover`へ進み、`/etc/dfu/meta_tmp.yml`をYAMLとして読み込む境界でメモリ不足になっていると判断できます。エラーは`r2p2.rb`のrescueで捕捉され、その後Shellが起動します。

まだ`meta_tmp.yml`の実際の内容とファイルサイズは取得できていません。Shellの起動直後にコマンドを送ると、`io-console`の端末サイズ問い合わせが入力バッファを読み捨てるため、文字列は画面へ表示されても実行されないことが分かりました。次回は端末問い合わせが終わったことを検出してから、CDC0へ一つずつコマンドを送ります。

## NFP1315と表示処理の判断

ソースツリーを検索した結果、NFP1315用の外部ライブラリは現在のXIAOビルドに含まれていません。NFPへ起動状態を表示しているように見える処理は、`picoruby-r2p2/ports/rp2040/xiao_boot_display.c`にあるSSD1306互換OLED向けの自前C実装です。

この実装の固定画面バッファは`display_frame`の1,024バイトです。表示コードはRubyヒープを使用せず、今回のYAML解析が発生させる`No more memory available`の直接原因とは考えにくいです。表示を無効にすれば約1 KiBのRAMと少量のFlashを回収できますが、NFPの起動状態表示を失います。現時点では表示を外さず、まずDFUメタデータ回復処理を修正します。必要になった場合だけ、表示無効化ビルドを比較実験に使います。

## 今回の実装・診断変更

`r2p2.rb`には起動段階を特定する一時ログを追加しています。`main.c`にはVM初期化、タスク生成、タスク実行時の例外分類をNFPへ表示する診断処理があります。XIAOのビルド設定には`mruby-struct`依存と208 KiBヒープの検証テストがあります。

実機調査用に`build/xiao/`へCDC0の起動ログ取得、端末問い合わせ応答、Shellコマンド送信のスクリプトとログを置いています。これらは再現用の生成物であり、今回の作業ではコミットしていません。

## 次回の開始手順

最初にXIAOのCDC0が列挙されていることを確認します。Shellが起動済みなら、端末問い合わせの応答が終わった後に次の読み取り専用コマンドを一つずつ送ります。

```text
ls -l /etc/dfu
cat /etc/dfu/meta_tmp.yml
cat /etc/dfu/meta.yml
```

`meta_tmp.yml`のサイズ、YAMLの構造、`meta.yml`との関係を確認した後、ホスト側に`DFU::Meta.recover`の最小テストを追加します。テストで意図する回復条件を固定してから、XIAOの少ないヒープでも一時メタデータを処理できるように実装を変更します。

修正後は次の順で検証します。

```text
mise run xiao:test
mise run xiao:build
UF2を書き込み
CDC0の起動ログ取得
通常起動時のDFU resolve確認
Shellの起動確認
```

NFP表示の無効化は、DFU修正後もメモリ不足が残る場合にだけ比較します。今回の証拠からは、先にNFPを外すより`Meta.recover`のYAML解析ピークを小さくする方が優先です。

## 未完了事項

XIAOからSeed3へのUART通信、Seed3の状態LED、POT 4系統、TRS MIDI入力、Seed3音声出力の実機受入確認はまだ完了していません。今回確認できたのはXIAOのVM初期化、Shell起動、R2P2アプリ探索時のDFUメタデータ回復エラーまでです。

また、今回の作業では修正をコミットしていません。次回はこの引き継ぎ文書と`partch-seed3-xiao#9`のコメントを確認してから、DFUメタデータの調査を再開します。
