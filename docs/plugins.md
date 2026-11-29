# 使用プラグイン

このガイドで使うのは **Ableton Live 12 Suite の純正デバイス** と、`D:\VST3` に置いた **自作 VST3 プラグイン 8本** だけです。他社製プラグインは使いません。ただしヘッドホン補正 EQ プラグインだけは例外です（[例外: ヘッドホン補正 EQ](#headphone-correction)）。

## 自作プラグイン

| プラグイン | 役割 | 主に使う工程 |
|---|---|---|
| [PitchEditor](#pitcheditor) | ボーカルのピッチ・タイミング補正 | ボーカルエディット |
| [DeEsser Pro](#deesser-pro) | 歯擦音の抑制 | ボーカル処理、マスタリング（軽く） |
| [Dynamic De-Resonance](#dynamic-de-resonance) | 耳に刺さる共鳴を、出た瞬間だけ抑える | ボーカル・ギター、マスタリング |
| [DynamicEQ Pro](#dynamiceq-pro) | 24バンドのダイナミック EQ ＋アナライザー | 音数の整理、マスキング対策、マスタリング |
| [FET76](#fet76) | FET 系コンプ／リミッター | ボーカル2段目、ドラムのパラレル、ベース |
| [Clipper Pro](#clipper-pro) | ピークを削るクリッパー | ドラムバス、マスタリング（Limiter の前） |
| [StereoImager Pro](#stereoimager-pro) | 帯域別のステレオ幅・相関メーター | 音数の整理、マスタリング、モノチェック |
| [LUFS Meter Pro](#lufs-meter-pro) | ラウドネス／トゥルーピークの計測 | リファレンス比較、マスタリング、検品 |

!!! note "インストールについて"
    すべて `D:\VST3` に入っています。Live の Settings → Plug-Ins で VST3 のカスタムフォルダに `D:\VST3` を指定し、プラグインを再スキャンしてください。

### PitchEditor

単音のボーカルのピッチとタイミングを、ノート単位で編集します。

- **使い方の要点**（ARA 非対応のため、Live では次の方式で使います）
    1. 新しい MIDI トラックに PitchEditor（インストゥルメント）を挿す
    2. 補正したいボーカルのオーディオファイルをプラグイン画面にドラッグ＆ドロップする。渡るのは元のファイルなので、タイミング編集・コンピング・トリム・クリップゲインのどれかをしたら、必ず先にそのトラックのクリップ範囲を選択して `Ctrl+J`（Consolidate）で1ファイルにし、統合後のファイルを渡す（工程順は コンピング → タイミング → Consolidate → ピッチ）
    3. 再生開始位置のマーカーとして、ボーカルの開始位置に MIDI ノートを1つ置く
    4. 元のボーカルトラックはミュートする
- **できること**: 音程・タイミング・長さの変更、ピッチクオンタイズ、ストレート化（揺れを減らす）、傾き、ノートの分割と結合、スケールスナップ、ドリフト平坦化、試聴、WAV 書き出し、Undo/Redo
- **スケール**: メジャー、ナチュラル／ハーモニックマイナー、メジャー／マイナーペンタ、クロマチック
- **制限**: ポリフォニック（和音）は扱えない。ノートの境界でわずかに遷移ノイズが出ることがある。大きなタイミング移動は制限される

### DeEsser Pro

歯擦音が出た瞬間だけ、検出した帯域を下げます。

| パラメータ | 範囲 | 既定値 | 使い方 |
|---|---|---|---|
| Threshold | −60〜0 dB | −20 | 歯擦音のときだけ GR が出る位置へ |
| Range | 0〜24 dB | 12 | 下げる量の上限 |
| Mode | Single Vocal / Allround | Single Vocal | 声単体は Single Vocal、バスやマスターは Allround |
| Processing | Wide / Split | Split | Split は検出帯域だけ下げる（自然） |
| Low Freq / High Freq | 1〜16 kHz / 2〜20 kHz | 5.5k / 20k | 検出する帯域 |
| Lookahead | 0〜15 ms | 0 | 子音の頭を逃すときに数 ms |
| Stereo Link | 0〜100 % | 100 | |
| Channels | Stereo / Mid / Side | Stereo | コーラスバスは Side も有効 |
| Audition | ON/OFF | OFF | 検出帯域だけを試聴して周波数を合わせる |
| External Sidechain | ON/OFF | OFF | |

- プリセット: Lead / Male / Female Vocal、Rap、Backing (Side)、Acoustic Guitar、Hi-Hat、Master (Gentle)
- Attack / Release は内部固定です

### Dynamic De-Resonance

スペクトルを解析して、共鳴ピークが出ている瞬間だけ抑えます。

| パラメータ | 範囲 | 既定値 | 使い方 |
|---|---|---|---|
| Depth | 0〜30 dB | 5 | 抑える強さ。まずは小さく |
| Sharpness | 0〜10 | 4 | 大きいほど細いピークだけを狙う |
| Selectivity | 0〜10 | 3.5 | 大きいほど目立つピークだけに反応 |
| Attack / Release | 1〜100 ms / 10〜500 ms | 5 / 50 | |
| Mix | 0〜100 % | 100 | |
| Delta | ON/OFF | OFF | 取り除いた成分だけを聴いて、削りすぎを確認 |
| Stereo Mode | Stereo / Mid/Side / Mid only / Side only | Stereo | |
| Low Cut / High Cut | 20〜2000 Hz / 2〜20 kHz | 50 / 20k | 処理する帯域の範囲 |
| 帯域ウェイト（6バンド） | Freq / Gain ±12 dB / Q | — | 帯域ごとに抑える強さの重み |

- プリセット: Vocal Smooth / De-ess、Ac. Guitar、Dist. Guitar、Drums OH、Mix Bus、Master Gentle M/S など
- レイテンシーが大きい（48 kHz で約 43 ms）ので、録音中のモニターには使わない

### DynamicEQ Pro

24バンドのダイナミック EQ です。レイテンシーは 0 です。

- **全体**: Output ±24 dB、Attack 0.1〜200 ms（既定 10）、Release 5〜2000 ms（既定 100）、External Sidechain。Attack / Release は全バンド共通
- **各バンド**: Freq 10 Hz〜30 kHz、Gain ±30 dB、Q 0.025〜40、Shape（Bell / Low Shelf / Low Cut / High Shelf / High Cut / Notch / Tilt Shelf）、Slope 6〜96 dB/oct、Dynamic ON/OFF、Dyn Range ±30 dB（既定 −6）、Threshold −60〜0 dB、Auto Threshold
- **アナライザー**: Pre / Post / サイドチェーンを表示（4.5 dB/oct の傾き補正つき）。Spectrum の代わりの確認用にも使える
- **制限**: バンドごとの M/S・L/R 処理はない（ステレオのみ）。M/S で EQ したいときは EQ Eight の M/S モードを使う

### FET76

1176 系の FET コンプ／リミッターです。Input を上げるほど深くかかります（スレッショルドは固定）。

| パラメータ | 範囲 | 既定値 |
|---|---|---|
| Input | −20〜+40 dB | 0 |
| Output | −30〜+20 dB | 0 |
| Attack | 1〜7（7 が最速。約 800 µs〜20 µs） | 3 |
| Release | 1〜7（7 が最速。約 1.1 s〜50 ms） | 5 |
| Ratio | 4 / 8 / 12 / 20 / All | 4 |
| Mix | 0〜100 % | 100 |
| Oversampling | 1x / 2x / 4x | 2x |
| Stereo Link | ON/OFF | ON |

- サイドチェーン入力・M/S・Bypass パラメータはありません（Live のデバイスのオン/オフで比較）
- Mix でパラレルコンプがプラグイン内で完結します

### Clipper Pro

天井を超えたピークを削ります。ハードからソフトまで連続的に変えられます。

| パラメータ | 範囲 | 既定値 | 使い方 |
|---|---|---|---|
| Input | −12〜+24 dB | 0 | 削る量はここで決める |
| Softness | 0〜100 % | 0 | 0 = ハード。歪みが気になるなら上げる |
| Ceiling | −24〜0 dBFS | 0 | |
| Output | −24〜+12 dB | 0 | |
| Link | ON/OFF | OFF | ON で音量を揃えたまま比較できる |
| Oversampling | 1x〜32x | 4x | マスターでは 8x 以上を推奨 |
| Filter | Low Latency / Linear Phase | Low Latency | |
| Delta | ON/OFF | OFF | 削った成分だけを聴く |
| Ceiling Guard | ON/OFF | ON | |

- Ceiling Guard が保証するのは **サンプルピーク** だけです。トゥルーピークの管理は後段の Limiter（True Peak モード）で行います

### StereoImager Pro

最大4バンドでステレオ幅を調整します。Side だけを処理するので、モノにしたときの音は変わりません。

- **主なパラメータ**: Bands 1〜4、Crossover（既定 120 / 800 / 6000 Hz）、各バンドの Width −100〜+100 %、Stereoize、Low Mono（20〜300 Hz）、Mono Safe、Phase Mode（Minimum / Linear）、Listen（Stereo / Mono / Side / Left / Right）
- **メーター**: ベクトルスコープ、**相関メーター**、バンドごとの相関、Mid / Side のスペクトル
- モノチェックは Listen = Mono、Side 成分の確認は Listen = Side で行えます

### LUFS Meter Pro

ITU-R BS.1770-4 / EBU R128 準拠のラウドネスメーターです。

- **表示**: Integrated、Short-term（3 s）、Momentary（400 ms）、各最大値、Loudness Range（LRA）、True Peak Max、Sample Peak、PLR、PSR、ラウドネスとダイナミクスの履歴グラフ
- **ターゲットプリセット**: Spotify、Apple Music、YouTube、Amazon、Deezer、Tidal、SoundCloud など。目標との差と、配信で再生されるときの予想ゲインを表示
- **ファイル解析**: 音声ファイルをドロップすると即座に解析できる（書き出し後の検品に使う）。A/B 比較で2つの測定の差を表示
- **使い方の注意**: Reset On Play が既定で ON なので、曲全体の Integrated を測るときは曲頭から止めずに再生する
- **制限**: m4a / AAC は読めない。相関メーター・スペクトラムはない（StereoImager Pro と併用）

## 例外: ヘッドホン補正 EQ プラグイン {#headphone-correction}

ヘッドホン補正（ATH-R70x のハーマンカーブ補正）を行う **補正 EQ プラグイン** は、このガイドで唯一の例外です。製品は問いません。**モニター専用** で、書き出しには絶対に乗せません。Windows + ASIO の Live にはシステム全体の補正が効かないため、Live の中にプラグインとして挿して運用します。

| 挿す場所 | ルール |
|---|---|
| Main トラック | デバイスチェーンの **一番最後**（Limiter などを使う場合もそれより後ろ）。途中に置くと、後段のコンプやリミッターが補正後の信号に反応する |
| REF（リファレンス）トラック | **同じ補正をトラックの最後** に挿す。REF は Ext. Out 直結で Main を通らないため、これがないと REF だけ補正なしで聞こえて比較が成り立たない。メーター（LUFS Meter Pro）より後ろに置く |
| 書き出し前 | Main の補正を **必ずオフ**（または削除）。オンのまま書き出すと補正カーブが焼き込まれる。REF はミュートするので書き出しには影響しない |

- デバイス名を「HP補正（書き出し前にOFF）」のように変えて、オン/オフ状態を見えるようにする
- 補正は聴取専用なので、測定値（LUFS Meter Pro など）には影響しない位置（メーターより後）に置く
- 書き出し後は、補正をオフにした状態で、書き出したファイルと元のセットを聴き比べて同じに聞こえることを確認する。詳しい手順は [01章](mixing/01-environment.md#mix-monitor-setup)

## Live 12 Suite 純正デバイス

| デバイス | 主な用途 | 主に使う工程 |
|---|---|---|
| EQ Eight | 掃除・味付けの EQ。Mode を M/S にすると Mid と Side を別々に EQ できる | 全工程 |
| Compressor | ボーカル・ベースのコンプ、サイドチェーン | ボーカル、ドラム、ベース |
| Glue Compressor | バスのまとまり | グループバス、マスタリング |
| Multiband Dynamics | 帯域別のダイナミクス。プリセット「OTT」 | 音数の整理、マスタリング |
| Drum Buss | ドラムの接着とトランジェント | ドラムバス |
| Saturator | 倍音付加（Bass Shaper カーブはベース向け） | ボーカル、ベース、マスタリング |
| Utility | ゲイン、モノ、Width、Bass Mono | 全工程 |
| Spectrum | スペクトラム表示 | 確認全般 |
| Hybrid Reverb / Reverb | リバーブ | 空間系 |
| Delay / Echo | ディレイ | 空間系 |
| Amp / Cabinet | ギターのアンプとキャビネット | ギター |
| Limiter | 最終段のリミッター（12.1 以降は True Peak モード、Maximize、M/S あり） | マスタリング |
| Auto Filter / Beat Repeat / Grain Delay | 演出 | オートメーション |

!!! tip "必要に応じて追加で自作すると効果が大きいもの"
    - **リファレンス比較プラグイン**: リファレンス曲を読み込み、LUFS を自動で揃えて A/B 切り替え（現状は Utility で手動調整）
    - **DynamicEQ Pro のバンドごとの M/S 対応**: マスタリングで M/S のダイナミック EQ ができる
    - **ボーカルのクリック／ブレス除去**: 現状は Live 純正にも自作にもないため、クリップ編集で代用
