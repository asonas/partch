# EasyEDA 移行ノート / powerbase-pd レビュー

tscircuit で設計した Partch の基板を EasyEDA Pro(嘉立创EDA专业版)へ移行する手順と、
その過程で実施した powerbase-pd の基板レビュー結果を記録する。

移行は `~/.claude/skills/easyeda-api`(WebSocket bridge + EasyEDA Pro API)を使って行う。

## 1. 移行手順(tscircuit → KiCad → EasyEDA)

### 前提
- EasyEDA Pro デスクトップクライアントに `run-api-gateway.eext` 拡張をインストールし、外部交互権限を有効化しておく
- bridge サーバを起動する(`node ~/.claude/skills/easyeda-api/scripts/bridge-server.mjs &`、ポート 49620-49629)

### 手順
```bash
cd schematic
# 1. tscircuit → KiCad PCB
npx tsci export powerbase-pd-pcb.circuit.tsx -f kicad_pcb -o powerbase-pd.kicad_pcb

# 2. ★KiCad バージョンヘッダを v9 → v8 に書き換える(後述の理由により必須)
perl -i -pe 's/\(version 20241229\)/(version 20240108)/' powerbase-pd.kicad_pcb
```

EasyEDA 側(bridge 経由で実行する JS):
```js
const raw = await eda.sys_FileSystem.readFileFromFileSystem("<absolute path>/powerbase-pd.kicad_pcb");
const buf = await raw.arrayBuffer();
const f = new File([buf], "powerbase-pd.kicad_pcb", { type: "application/octet-stream" });
await eda.sys_FileManager.importProjectByProjectFile(
  f, "KiCad",
  { importOption: "ImportDocumentExtractLibraries", associateFootprint: true },
  // 既存プロジェクトに追加する場合:
  { operation: "Existing Project", existingProjectUuid: "<Partch project uuid>" },
  // 新規プロジェクトにする場合:
  // { operation: "New Project", newProjectOwnerTeamUuid: "/Users/asonas/Documents/EasyEDA-Pro/projects", newProjectName: "..." },
  { ownerTeamUuid: "/Users/asonas/Documents/EasyEDA-Pro/projects", createDeviceForSingleSymbol: true }
);
```

### ★核心の知見: KiCad バージョン
tscircuit(`circuit-json-to-kicad`)は KiCad v9 のヘッダ `(version 20241229)` を出力するが、
**EasyEDA Pro の KiCad パーサは v8 までしか受け付けず、v9 のままだと `importProjectByProjectFile` が
例外を投げずに `undefined` を静かに返して失敗する**。ヘッダを `(version 20240108)`(KiCad 8)に
書き換えると、構造はそのままで正常にインポートできる。

### bridge / API 上の注意点
- enum グローバル(例 `ESYS_ImportProjectImportOption`)は実行コンテキストに注入されない。
  ドキュメント記載の文字列値(例 `"ImportDocumentExtractLibraries"`)を直接渡す。
- `readFileFromFileSystem(uri)` はデスクトップクライアント限定で、絶対パスのローカルファイルを
  直接読める(base64 転送は不要)。外部交互権限が必要。
- **`pcb_Drc.check(strict, userInterface=true, ...)` を bridge 経由で呼ぶと UI パネルが拡張の
  イベントループをブロックし、EDA ウィンドウが切断される**。DRC は `userInterface=false` で呼ぶか
  EasyEDA 上で手動実行する。

### 移行で失われる/要注意の項目
| 項目 | 内容 | 対応 |
|------|------|------|
| JLCPCB 部品番号(C コード) | フットプリントは `tscircuit:resistor_res0603` 等の汎用ジオメトリになり、LCSC 部品との紐付けが消える。このままでは PCBA 不可 | EasyEDA で各部品に LCSC 部品を再アサイン(BOM 対応表は §2) |
| 回路図 | PCB 単独インポートのため移らない | 必要なら EasyEDA で別途作成 |
| サーマルビア | standalone `<via>`(各 TPS5430 の PowerPAD 下 4 個 × 3)が "tscircuit:Unknown" の部品として取り込まれる | GND(A/B)・C_RAW(C)ネット接続が保持されているか要確認 |
| ネット名 | point-to-point 配線が `.A_CB > .PIN1 TO .A_U > .BOOT` のような自動生成名になる(接続自体は正しい) | 気になればリネーム |
| 板外形・ベタ | Edge.Cuts・裏面 GND ベタが取り込めたか未検証 | EasyEDA で目視確認 |

## 2. powerbase-pd レビュー結果(2026-06-27、データシート照合済み)

### 実 defect(対処推奨)
**出力フェライトビーズ C1015 の電流定格不足。**
A_FB/B_FB/C_FB に使われている C1015 は Sunlord **GZ2012D101TF**(100Ω@100MHz、**定格 800mA**、DCR 150mΩ、0805)。
各レールは仕様 1A で、このビーズはレール電流を直列に通す。800mA < 1A のためビーズが飽和して
フィルタ効果が落ち、150mΩ で発熱する。**1.5〜2A 定格の電力用フェライト(1206/1210、低 DCR)へ変更**を推奨。

### 注意点(設計判断・検証)
- **TVS のクランプ電圧 vs TPS5430 絶対最大**: D2 = C113962 = **SMAJ24A**(VRWM 24V、ブレークダウン 29.5V、
  クランプ 38.9V)。20V バスに標準動作では導通せず妥当だが、サージ時のクランプ 38.9V が TPS5430 の
  絶対最大 36V をわずかに超える。SMAJ22A 等(クランプ約 35.5V)の方が保護協調は良好。
- **TPS5430 の ENA が全て未接続(浮き)**: 内部プルアップにより「浮き=有効」でバック(A/B)は起動する。
  ただしインバーティング(C)は ENA しきい値が IC GND(=-12V)基準になるため、起動挙動を確認するか
  SLVA257 のイネーブル分圧を検討する。
- **出力セラミックの DC バイアス減衰**: C52306 = 22µF **25V** X5R 1210。12V レールでは実効容量が
  約 35〜50% 低下(22µF → 約 11〜14µF)。3 個並列 + 10µF で足りているが認識しておく。

### 確認できて問題なかった項目
- **CH224K 20V 要求設定**: CFG1/2/3 を全て NC(浮き)= 20V 要求。データシート §6.3 で明記
  (「the resistor configuration NC in the figure is 20v」)。最重要の単一点リスクだが**正しい**。
- **USB-C(C165948)ピン対応**: VBUS(pin15/16)→VIN_RAW、GND タブ・シールド、CC1/CC2、DP/DM の配線すべて正しい。
- **TPS5430(C9864)ピン対応**: VIN/GND/PowerPAD/BOOT-PH(ブートストラップ)/PH-インダクタ/VSENSE 分圧、
  インバーティング C の FB 分圧(系 GND 〜 -12V、計算上 -12.05V)すべて正しい。
- **キャッチダイオード C8678 = SS34**(40V/3A): 逆電圧 32V・電流ともに余裕あり適切。
- **入力コンデンサ C77102 = 10µF 50V X7R**: 20V バスに十分なマージン。

### BOM ↔ LCSC 対応表(EasyEDA での部品再アサイン用)
| Designator | LCSC | 部品 |
|------------|------|------|
| U1 | C970725 | CH224K(PD シンク) |
| A_U/B_U/C_U | C9864 | TPS5430DDAR |
| A_L/B_L/C_L | C83454 | SWPA6045S220MT 22µH |
| A_D/B_D/C_D | C8678 | SS34(40V/3A Schottky) |
| **A_FB/B_FB/C_FB** | **C1015** | **GZ2012D101TF フェライト(800mA = 要変更)** |
| D2 | C113962 | SMAJ24A TVS |
| F1 | C960026 | PTC ヒューズ 2A/30V |
| J1 | C165948 | USB-C(TYPE_C_31_M_12) |
| J2 | C492443 | 16pin Eurorack ヘッダ |
| C2/C3/*Cin/*Cf | C77102 | 10µF 50V X7R 1210 |
| *Co1/*Co2/*Cbk | C52306 | 22µF 25V X5R 1210 |
| *Cb | C57112 | 10nF 0603 |
| *Cff | C14858 | 100pF 0603 |
| C1 | C29936 | 1µF 0603 |
| R1 | C21190 | 1k |
| R3 | C23162 | 4.7k |
| A_Rt/C_Rt | C23258 | 88.7k |
| B_Rt | C2930090 | 30.9k |
| A_Rb/B_Rb/C_Rb/R2 | C25804 | 10k |
| D1 | C965864 | XL_1606SYGC サイドビュー LED |

## 3. EasyEDA 上の現状(2026-06-27 時点)
- **Partch プロジェクト**(uuid `28a53db886977511aafe36936cea737fca0863c184d55d2326582a84e41cd04d`)に
  PCB「powerbase-pd」(uuid `c086180a71d4d597`)を取り込み済み。bridge 再起動後も保持を確認。
  - 構成: Board1(PCB1)/ powerbase-pd(PCB)/ Panel1
- 検証中に作成した不要プロジェクトが残存:**「PB v8 test」「Partch roundtrip probe」**(手動削除してよい)。

## 4. 残タスク
- C1015 を電力フェライトへ変更(tscircuit ソース修正 → 再生成)
- EasyEDA で DRC(`userInterface=false`)を実行し、ビア接続・板外形・裏面ベタを機械確認
- 他基板(usb-audio-interface, basic-oscillator v3, cd-player-power 等)を同手順で移行
