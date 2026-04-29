# WILD GLYPH QUEST

`WILD GLYPH QUEST` は、Vite + React + Canvas API で作った小規模なオリジナルのモンスター収集 RPG 風 SPA です。

ブラウザだけで、フィールド移動、草地での遭遇、ターン制バトル、経験値による成長、仲間化、仲間一覧の確認を遊べます。外部画像、外部音声、CDN は使わず、図形・テキスト・Canvas 描画のみで構成しています。

## ローカル起動方法

```bash
npm install
npm run dev
```

起動後、表示された URL をブラウザで開きます。通常は次の URL です。

```text
http://localhost:5173
```

## ビルド方法

```bash
npm run build
```

ビルド成果物は `dist` ディレクトリに作成されます。

## 操作方法

- タイトル画面の `START` でゲーム開始
- フィールドでは矢印キーまたは WASD で移動
- スマホでは画面左下の仮想十字キーで移動
- 草地に入ると一定確率で野生生物と遭遇
- バトルでは `Strike`、`Skill`、`Guard`、`Befriend`、`Flee` を選択
- `COLLECTION` で仲間一覧を確認

## Vercel への手動デプロイ方法

Vercel CLI を使う場合は、事前に Vercel へログインし、プロジェクトを連携してください。

```bash
npm install
npm run build
npm install --global vercel@latest
vercel pull
vercel build
vercel deploy --prebuilt
```

本番デプロイの場合は Vercel CLI の案内に従うか、必要に応じて `--prod` を付けます。

```bash
vercel build --prod
vercel deploy --prebuilt --prod
```

## GitHub Actions による CI/CD

`.github/workflows/deploy.yml` に Vercel CLI を使ったデプロイ workflow を含めています。

- `main` ブランチへの push で production デプロイ
- pull request で preview デプロイ
- workflow 内で `npm ci`、`npm run build`、`vercel pull`、`vercel build`、`vercel deploy --prebuilt` を実行

## 必要な GitHub Secrets

GitHub リポジトリの `Settings` → `Secrets and variables` → `Actions` で、次の Secrets を登録してください。

```text
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
```

トークンや ID はコードへ直書きせず、必ず GitHub Secrets から参照します。

## ダミー API POST

仲間化に成功した時、またはバトル勝利時に、`src/game/api.js` の `submitGameEvent` から次のダミー API へ POST します。

```text
https://jsonplaceholder.typicode.com/posts
```

送信内容は次の形式です。

```json
{
  "eventType": "battle_victory",
  "creatureName": "Dewbun",
  "level": 5,
  "timestamp": "2026-04-29T00:00:00.000Z",
  "partySize": 2
}
```

API 通信に失敗してもゲームは停止しません。成功または失敗は `console` とバトルログに表示されます。

## 既存作品の固有要素について

このプロジェクトは完全オリジナル作品として実装しています。既存の有名モンスター収集作品に関連する固有名詞、キャラクター名、道具名、地名、技名、UI 名、世界観用語、特徴的なデザイン要素は使っていません。

ゲーム構造は一般的な収集 RPG の基本要素である、フィールド移動、野生生物との遭遇、ターン制バトル、経験値成長、仲間化を小規模にまとめたものです。

## 今後の拡張案

- セーブデータを `localStorage` に保存
- 仲間の並び替えや先頭交代
- マップの追加
- 生物ごとの固有アニメーション
- スキルの追加と複数選択 UI
- 簡易ショップや回復地点
- 実 API へのイベント送信
