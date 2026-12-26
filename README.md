# plaza-menu(広場メニュー)

雪の島の「広場」を入口にして、ギルドのブログやチャットなどのページを、建物の中に埋め込んで開けるWebサイトです。
ゲーム「Whiteout Survival」のサーバー(州)のコミュニティ向けに作りました。

*A 3D "plaza" portal page. Each building on a snowy island opens one of your community's web pages in an embedded frame. Static HTML/JS (three.js), no server-side code. Docs are in Japanese.*

## できること

- 立体の広場をドラッグで移動、拡大・縮小(スマホ対応、ミニマップ付き)
- 建物を押すと、そのページを広場の中で開く。`#blog` のようなアドレスで直接開ける
- 1つの建物から複数のページを選ばせる(リストボックス、前回の選択を記憶)
- URLが未設定の建物は「準備中」になる。使わない建物は外せる
- 立体表示ができない端末では、ページ一覧を出す
- かがり火と花火

PHPやデータベースは不要です。ファイルを置くだけで動きます。

## すぐ試す

1. このリポジトリをダウンロードする
2. `web/index.html` をブラウザで開く(インターネット接続が必要)

`web/config.js` が無いときは、見本の `web/config.sample.js` で動きます。

## 自分のサイトで使う

1. `web/config.sample.js` をコピーして `web/config.js` を作り、サイト名・看板の文字・各ページのURLを書く
2. `web` フォルダの中身を、サーバーの公開フォルダ(例: `public_html/plaza/`)にアップロードする

```js
window.PLAZA_CONFIG = {
  siteName: 'わたしたちの広場',   // ロゴとタブに出る名前
  emblem: '0000',                 // 城の屋上の看板の文字(サーバー番号など)。'' なら出さない
  pages: [
    { id: 'blog', building: 'blog', name: 'ギルドブログ', short: 'ブログ',
      url: 'https://example.com/blog/', description: '記事を読む・書く', note: '' },
    // ...
  ],
};
```

建物は `blog` `command` `factory` `map` `chat` `memo` `news` の7種類です。詳しくは [設置手順書](設置手順書.md) を見てください。

`config.js` は `.gitignore` でリポジトリから外してあります。自分のサイト用の設定は、別のリポジトリなどで管理してください。

## 一緒に使えるページ

広場の建物には、どんなページでも埋め込めます。同じ作者による次のページも、順次公開する予定です。

| 建物 | ページ |
| --- | --- |
| `blog` | ギルドブログ |
| `command` | 王国ルール |
| `factory` | 兵器工場 作戦配置マップ |
| `map` | ステーション管理ツール |
| `chat` | チャット |
| `memo` | メモ帳 |
| `news` | ニュース局 |

## ファイル

```
web/                 サーバーに置くもの
  index.html         画面の骨組み
  style.css          見た目
  config.sample.js   設定の見本(コピーして config.js を作る)
  app.js             操作(移動、建物を開く、ミニマップ)
  scene.js           広場と建物の形
  lib/               three.js(広場で使う部分だけ)とそのライセンス
docs/
  設計書.md           作りと変更のしかた
  libリファレンス.md   lib に入っている three.js の機能
  ライセンスと利用規約.md
設置手順書.md
CHANGELOG.md
```

## ライセンス

[MIT License](LICENSE)

使っている部品:

| 部品 | ライセンス |
| --- | --- |
| [three.js](https://threejs.org/) 0.170.0(`web/lib/three.plaza.min.js`) | MIT(`web/lib/three.LICENSE.txt`。消さずに一緒に置く) |
| [Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One)(Google Fonts から読み込み) | SIL Open Font License 1.1 |

## おことわり

これはファンが作った非公式のツールです。Whiteout Survival の運営会社とは関係ありません。
ゲームの画像や素材は使っていません。広場と建物は、すべてプログラムで描いています。
