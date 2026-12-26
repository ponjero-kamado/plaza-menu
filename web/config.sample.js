/*
 * 広場の設定ファイル（見本）
 *
 * 使い方: このファイルをコピーして config.js という名前で保存し、config.js のほうを書き換えてください。
 *         config.js が無いときは、この見本で動きます。文字コードは UTF-8 のまま保存してください。
 *
 * siteName    … 左上のロゴとタブに出るサイト名
 * emblem      … 司令部（城）の屋上の看板に出す文字。サーバー番号など。'' なら看板を出さない
 *
 * pages の1件ごと:
 * id          … アドレスの末尾に付く名前（半角英数字）。例: .../plaza/#blog
 * building    … 建物の種類。blog / command / factory / map / chat / memo / news（1種類につき1つ）
 * name        … 看板と一覧に出る名前。'' のときは short、それも '' なら建物の種類の名前
 *               （blog=ブログ、command=司令部、factory=兵器工場、map=マップ管理、chat=チャット、memo=メモ帳、
 *                 news=ニュース局。news はスケート場の場所に建つ）
 * short       … 画面上部のメニューに出る短い名前。'' のときは name と同じ
 * url         … 埋め込むページのURL。'' のままにすると「準備中」になる
 * choices     … 1つの建物から複数のページを選ばせたいとき、url の代わりに [{ name, url, note }] を並べる
 * description … 一覧に出る説明
 * note        … ページを開いたとき上に出るひとこと（不要なら ''）
 *
 * 建物ごと消したいときは、その { ... }, をまるごと削除してください。
 * このファイルは誰でも読めます。パスワードや秘密のアドレスは書かないでください。
 */
window.PLAZA_CONFIG = {
  siteName: 'わたしたちの広場',
  emblem: '0000',

  pages: [
    {
      id: 'blog',
      building: 'blog',
      name: 'ギルドブログ',
      short: 'ブログ',
      url: '', // 例: 'https://example.com/blog/'
      description: '記事を読む・書く',
      note: '',
    },
    {
      id: 'command',
      building: 'command',
      name: '王国ルール',
      short: '王国ルール',
      url: '', // 例: 'https://example.com/rules/'
      description: 'サーバーのルール',
      note: '',
    },
    {
      id: 'factory',
      building: 'factory',
      name: '兵器工場',
      short: '兵器工場',
      // 似たページが複数あるときは、url ではなく choices に並べる（上から順にリストに出る）
      choices: [
        { name: '兵器工場 1', url: '' }, // 例: 'https://example.com/factory-1/'
        { name: '兵器工場 2', url: '' },
      ],
      description: '参戦者の登録と作戦配置',
      note: '',
    },
    {
      id: 'map',
      building: 'map',
      name: 'マップ管理',
      short: 'マップ',
      url: '',
      description: '施設の貸出状況と座標',
      note: '',
    },
    {
      id: 'chat',
      building: 'chat',
      name: 'チャット',
      short: 'チャット',
      url: '',
      description: '世界チャットと同盟チャット',
      note: '',
    },
    {
      id: 'memo',
      building: 'memo',
      name: 'メモ帳',
      short: 'メモ帳',
      url: '',
      description: '名前とメモを書き残す掲示板',
      note: '',
    },
    {
      id: 'news',
      building: 'news', // スケート場の場所
      name: 'ニュース局',
      short: 'ニュース局',
      url: '',
      description: '日付ごとのニュース動画',
      note: '',
    },
  ],
};
