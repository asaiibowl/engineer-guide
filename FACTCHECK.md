# ファクトチェック記録（2026-11-29）

改修前の `docs/`（mixing 00〜12、mastering 00〜07、README）を対象に行ったファクトチェックの記録です。サイトには公開しません（`docs/` の外に置いています）。
行番号は改修前のファイルのものです。「対応」列は改修後の扱いを示します。

凡例: ❌ 誤り / ⚠ 古い・不正確・誤解を招く / △ 補足が必要 / 🔍 要実機確認

## 1. Ableton Live 12 の機能・名称

| 箇所 | 改修前の記述 | 判定 | 事実 | 対応 |
|---|---|---|---|---|
| mastering/04:52 | 「Live の Limiter はトゥルーピーク検出がない」 | ❌ | Live 12.1 で Limiter が刷新され、Ceiling Mode（Standard / Soft Clip / True Peak）、Maximize、L/R・M/S ルーティング、Lookahead 1.5/3/6ms、Link が追加された [1][2][3] | True Peak モード前提で書き直し |
| mastering/04:52 | Ceiling -1.0dB で「余裕を持たせる」 | ❌ | 目標値と同じ値で余裕はゼロ。Standard モードではインターサンプルピークが残る | True Peak モード＋Ceiling は目標 TP に合わせる |
| mastering/04:53 | 「Gain を少しずつ上げる」 | ⚠ | 正式名は Input Gain。Maximize をオンにすると Threshold を下げて音圧を上げる操作になる [3] | 両方の操作を記載 |
| mixing/03:54 | 「Live にはピッチ編集機能がない」 | ❌ | 12.1 で Auto Shift（リアルタイム補正）が追加された [1] | 本ガイドは自作 PitchEditor のみを使う方針に変更。記述は削除 |
| mixing/08:88 | 「Amount に相当する調整は Dry/Wet ノブ」 | ❌ | Multiband Dynamics の Amount は全バンドの圧縮/伸張量を縮めるつまみで Dry/Wet ではない [3] | 修正 |
| mixing/08:72 | 「EQ Eight は各バンドを M/S モードにできる」 | ❌ | Mode（Stereo / L/R / M/S）はデバイス全体の設定。Edit スイッチで編集するカーブ（M か S）を切り替える [3] | 修正 |
| mastering/03:45 | 「バンド1を S（Side）に割り当て」 | ⚠ | 同上。Edit を S にしてからバンドを設定する | 修正 |
| mixing/07:36 | Cabinet「Dual マイク設定が無難」 | ❌ | Dual はモノ/ステレオ処理の切替。マイクはタイプ（Condenser/Dynamic）と位置（Near On-Axis / Near Off-Axis / Far）[3] | 修正 |
| mixing/02:24 ほか | 「フリーズ → フラット化」 | ⚠ | Live 12.2 で **Bounce Track in Place** に改称、Bounce to New Track も追加 [4][5] | 新名称に変更 |
| 全般 | 「マスタートラック」「Master」 | ⚠ | Live 12 では **Main** トラックに改称 [6] | Main に統一 |
| mixing/03:44 | Warp は Complex Pro（「ボーカルの劣化が最も少ない」） | ⚠ | Complex/Complex Pro はポリフォニック・曲全体向け。単音のボーカルは Tones も候補 [7] | 両方を候補として記載 |
| mixing/03:28 | 「Live 12 はテイクレーン標準対応」 | △ | テイクレーンは Live 11 から | 表現修正 |
| mixing/02:58 | REF の Ext. Out 直結は「一手間かかる」 | ⚠ | Audio To を Ext. Out にするだけ | 修正（推奨手順として採用） |
| mixing/11:37 | 「Live 標準 Spectrum / Meter」 | ⚠ | Live に「Meter」というデバイスはない | 削除 |
| mastering/02:37 | Glue の Attack 10〜30ms | △ | Attack は段階値（0.01/0.1/0.3/1/3/10/30ms）🔍 | 「10ms か 30ms」と記載 |
| mastering/03:38-46 | サイドの低域処理を EQ で | △ | Utility の **Bass Mono**（50〜500Hz）で済む [3] | 追記 |
| mastering/06:44 | 「迷ったら POW-r 系」 | ⚠ | マニュアルは Triangular が初期値で副作用が最も少ないとする [8] | 配信のみの方針のため 24bit・No Dither に整理 |
| mastering/06:28 | 24bit 配信はディザなし | △ | Live は 32bit 未満の書き出しでディザが初期値 Triangular。No Dither を自分で選ぶ必要がある [8] | 明記 |
| mastering/01:17・mixing/11 | 2mix は 24bit 以上 | △ | Ableton は 32bit float での書き出しを推奨 [8] | 32bit float 推奨に変更 |
| mastering/06:58 | Normalize オフ | △ | 判断は正しい。Live の Normalize はピーク基準 [8] | 理由を追記 |
| mastering/01:29 + 06:55 | 処理は 2mix トラック、書き出しは Master 全体 | ❌ | リファレンス曲が書き出しに混ざる | リファレンスは Ext. Out 直結＋書き出し前にミュートする手順を追加 |
| mastering/01:25 | Preferences → Audio | △ | Windows 版は Settings 表記 | 修正 |
| mixing/03:59 | 該当トラックをソロにしてエクスポート | ⚠ | Main やリターンのエフェクトが乗る恐れ | Cubase 往復自体を削除（PitchEditor 方針） |
| mixing/08:87 | Multiband Dynamics の「OTT」プリセット | 🔍 | Core Library に OTT プリセットがあるとユーザー確認済み。場所は要実機確認 | 維持 |
| mixing/05:49 | Drum Buss Drive「1〜3dB」 | 🔍 | Drive の単位表示が未確認 | 「控えめに」と表現 |
| mixing/10:66 | テープストップは Beat Repeat で | ⚠ | Beat Repeat はテープストップ専用ではない | 修正 |
| mixing/04:75 | Saturator のカーブ | △ | 12.1 で Bass Shaper カーブ追加、画面再設計 [2] | ベース章で言及 |
| 日本語 UI 表記全般 | 「ファイル → オーディオ/ビデオをエクスポート」など | 🔍 | 日本語 UI の正確な表記は未確認 | 英語 UI 名を主に記載 |

## 2. 配信・ラウドネス

| 箇所 | 改修前の記述 | 判定 | 事実 | 対応 |
|---|---|---|---|---|
| mastering/04:23 ほか | 最終マスターは -1.0dBTP 以下が標準 | ⚠ | Spotify は -14 LUFS より大きいマスターは **-2dBTP 以下** を推奨 [9]。AES TD1008 は -1dBTP を上限とする [10] | ラウドなマスターは -2dBTP、-14 LUFS 前後なら -1dBTP |
| mastering/04:27 | Spotify は約 -14 LUFS 基準 | △ | 正しい。Premium は Loud -11 / Normal -14 / Quiet -19。Web プレイヤーと一部の外部機器ではノーマライズされない [9] | 補足 |
| mastering/04:27 | Apple Music も自動調整 | △ | Sound Check は約 -16 LUFS（第三者情報）[11] | 値を補足 |
| mastering/04:31 | TikTok/リールではノーマライズが効かない | ⚠ | ノーマライズしているとする情報源が複数ある。値は非公開 [12] | 断定を削除 |
| mastering/06:35 | YouTube も約 -14 LUFS でノーマライズ | △ | 大きい曲を下げるだけで静かな曲は上げない [13] | 補足 |
| — | アルバムノーマライズ | △ 抜け | Spotify はアルバム連続再生時にアルバム単位のゲインを使う。曲間の音量差はそのまま残る [9] | 新章（mastering/06-album）で扱う |
| mastering/04:41-42 | 系統別 LUFS 目安 | ⚠ | 出典なし | 「例」と明記し、リファレンスの実測を基準にする |
| mastering/05:21・07:29 | 相関は「常時プラス圏」 | ⚠ | 広い素材では一瞬マイナスに振れるのは普通 | 「持続的にマイナスにならない」に修正 |
| mastering/06:14 | 配信入稿は 24bit | △ | Spotify は 24bit（FLAC/WAV）を推奨、44.1kHz 以上で元のレートのまま [14] | 維持 |

## 3. サードパーティ製プラグイン（改修後はすべて削除し、Live 純正と自作に置き換え。OTT は Live 付属のため維持）

| 箇所 | 記述 | 判定 | 置き換え先 |
|---|---|---|---|
| mixing/03:96 | 「Bertom Denoiser Pro（無料）」 | ❌ | 無料なのは Denoiser Classic、Pro は有料 [15] → 削除。クリップゲインと手動の処理で代用 |
| README:93 | Graillon 2 | ⚠ | Graillon 3 が出ている [16] → 削除（PitchEditor） |
| mastering/04:61 | Venn Free Clip | ⚠ | 現行は Free Clip 2 → Clipper Pro |
| TDR Nova | ダイナミック EQ・ディエッサー | — | DynamicEQ Pro / DeEsser Pro |
| Voxengo SPAN | アナライザ・相関 | — | Spectrum / DynamicEQ Pro のアナライザー / StereoImager Pro |
| Youlean Loudness Meter 2 | LUFS | — | LUFS Meter Pro |
| Valhalla Supermassive | リバーブ | — | Hybrid Reverb |
| GClip | クリッパー | — | Clipper Pro |
| Ignite Emissary / NAM | アンプシミュ | — | Amp / Cabinet |

## 4. モニター環境

| 箇所 | 改修前の記述 | 判定 | 事実 | 対応 |
|---|---|---|---|---|
| mixing/01:73 | EQ APO / SoundID はシステム側で補正 | ❌ | Windows + ASIO の Live にはシステム全体の補正が効かない [17] | Main の最後に補正プラグインを挿し、書き出し前にオフ |
| mixing/01 | ハーマン補正で「基準はすでに信頼できる」 | ⚠ | 補正プロファイルは他人の個体の測定。ハーマンターゲットはフラットではなく低域シェルフを含む | 注意として追記 |
| mixing/01:65 | スマホスピーカーはモノ | ⚠ | 現行機はステレオが主流 | 修正 |
| mixing/06:57 | スマホは 100Hz 以下が出ない | ⚠ | 実際は 200〜300Hz 以下がかなり落ちる | 修正 |
| mixing/03:48 | ダブルのズレは 30ms 以内 | ⚠ | 子音頭は 10〜20ms でもフラムに聞こえる | 修正 |

## 5. アーティスト名

README・mixing・mastering に計 40 箇所以上（長谷川白紙、原口沙輔、Ado、平沢進）。制作手法の断定（例: 「〜の語尾は確実に編集によるもの」）も含んでいた。改修後はすべて削除し、音の特徴だけで書く。

## 6. 構成上の欠落

- アルバム（EP）単位の工程がなかった（曲順、曲間の音量・トーン統一、ギャップ/フェード、アルバムノーマライズ）→ `mixing/13-album-mix-review.md` と `mastering/06-album.md` を新設
- mastering/00 の責任分界表に「曲間」があるのに本文で扱っていなかった

## 7. 要実機確認（🔍）

- Live 12 日本語 UI の各メニュー表記
- Multiband Dynamics の OTT プリセットの場所
- Glue Compressor の Attack 段階値
- Drum Buss Drive の単位
- Limiter の Lookahead 初期値

## 出典

1. https://www.ableton.com/en/blog/live-121-adds-auto-shift-drum-sampler-and-more-now-in-public-beta
2. https://www.ableton.com/en/blog/live-121-is-out-now/
3. https://www.ableton.com/en/manual/live-audio-effect-reference/
4. https://www.ableton.com/en/release-notes/live-12/
5. https://www.ableton.com/en/blog/live-12-2-is-out-now/
6. https://forum.ableton.com/viewtopic.php?p=1826756
7. https://www.ableton.com/en/live-manual/12/audio-clips-tempo-and-warping
8. https://www.ableton.com/en/manual/managing-files-and-sets/
9. https://support.spotify.com/artists/article/loudness-normalization/
10. https://productionadvice.co.uk/td1008/
11. https://www.meterplugs.com/blog/2022/03/23/apple-switch-to-lufs.html
12. https://openclip.app/learn/audio-normalization
13. https://productionadvice.co.uk/youtube-loudness/
14. https://support.spotify.com/artists/article/audio-file-formats/
15. https://www.kvraudio.com/news/bertom-audio-releases-denoiser-v3-0-0-free-and-pro-versions-56989
16. https://www.auburnsounds.com/blog/Introducing-Graillon-3.html
17. https://support.sonarworks.com/hc/en-us/articles/4403762618130
