# forge-neo-openpose-edit

Forge Neo の ControlNet プレビューに「Edit」ボタンを追加し、
sd-webui-openpose-editor（fabiencomte フォーク, dist 配置済み）をモーダルで開く拡張。
編集後に「ControlNetにポーズを送信」を押すと、結果が ControlNet に反映されます。

## 導入
入手は [Releases](https://github.com/gororinco/forge-neo-openpose-edit/releases) ページの Assets にある `forge-neo-openpose-edit.zip` をダウンロードしてください。
（緑の「Code」ボタンからの Download ZIP でも中身は同じですが、展開時のフォルダ名に `-main` が付きます）

Download `forge-neo-openpose-edit.zip` from the Assets on the [Releases](https://github.com/gororinco/forge-neo-openpose-edit/releases) page.
1. `forge-neo-openpose-edit` フォルダごと、Forge Neo の `extensions` フォルダに置く
2. Forge Neo を再起動（ブラウザは Ctrl+F5）

## 使い方
1. ControlNet: Type を OpenPose、プリプロセッサを openpose 系にして画像を入れる
2. プリプロセッサのプレビュー（💥）を実行
3. プレビュー右下の JSON / Download / Close の並びに出る「Edit」をクリック
4. エディタで編集 →「ControlNetにポーズを送信」
5. Esc、× ボタン、背景クリックで閉じる（送信しないで閉じると変更は反映されません）

## 前提・制限
- `http://127.0.0.1:7860/openpose_editor_index` でエディタが開くこと
  （`/openpose_editor` は未レンダリングのテンプレートなので JSON エラーが出ます）
- プレビュー実行後（JSON リンクが出た後）にだけ Edit が表示されます
- 入力画像があれば背景として読み込みます（取得できない場合は黒背景）
- Python 側は一切変更しません（JS と CSS のみ）
- 動作確認環境：Forge Neo Version neo 2.33（他のバージョンでは未確認）
