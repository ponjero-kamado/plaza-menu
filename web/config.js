/*
 * 広場の設定ファイル
 * ふだん書き換えるのは、このファイルだけです。文字コードは UTF-8 のまま保存してください。
 *
 * id          … アドレスの末尾に付く名前（半角英数字）。例: .../plaza/#blog
 * building    … 建物の種類。blog / command / factory / map / chat / memo（1種類につき1つ）
 * name        … 看板と一覧に出る名前
 * short       … 画面上部のメニューに出る短い名前
 * url         … 埋め込むページのURL。'' のままにすると「準備中」になる
 * description … 一覧に出る説明
 * note        … ページを開いたとき上に出るひとこと（不要なら ''）
 * choices     … 1つの建物に似たページが複数あるときに使う（url の代わりに書く）。
 *               開いたときにリストボックスで選べる。name か url が '' のものは一覧に出ない。
 *               1つも残らなければ「準備中」になる
 *               { name: 'リストに出る名前', url: 'URL', note: 'ひとこと（省略可）' }
 *
 * 建物ごと消したいときは、その { ... }, をまるごと削除してください。
 */
window.PLAZA_CONFIG = {
  siteName: 'わたしたちの広場',

  pages: [
    {
      id: 'blog',
      building: 'blog',
      name: 'ギルドブログ',
      short: 'ブログ',
      url: '', // 設置したら書く。例: https://example.com/1289Blog/index.html
      description: '記事を読む・書く、移民申請',
      note: 'Discordログインは「新しいタブ」で開いてください',
    },
    {
      id: 'command',
      building: 'command',
      name: '#1289 司令部',
      short: '司令部',
      url: '', // 設置したら書く。例: https://example.com/1289/index.html
      description: '王国管理ダッシュボード',
      note: 'Discordログインは「新しいタブ」で開いてください',
    },
    {
      id: 'factory',
      building: 'factory',
      name: '兵器工場',
      short: '兵器工場',
      // 似たページが複数あるので、url ではなく choices に並べる（上から順にリストに出る）
      choices: [
        { name: '兵器工場 1', url: '' }, // 設置したら書く。例: https://example.com/1289-Rin-heiki-Rg/
        { name: '兵器工場 2', url: '' },
      ],
      description: '参戦者の登録と作戦配置',
      note: '',
    },
    {
      id: 'map',
      building: 'map',
      name: 'マップ管理ツール',
      short: 'マップ管理',
      url: '', // 設置したら書く。例: 'https://example.com/map/'
      description: '施設・ステーションの貸出状況と座標',
      note: '',
    },
    {
      id: 'chat',
      building: 'chat',
      name: 'チャット',
      short: 'チャット',
      url: '', // 設置したら書く。例: 'https://example.com/chat-board-p/'
      description: '世界チャットと同盟チャット',
      note: '',
    },
    {
      id: 'memo',
      building: 'memo',
      name: '一言メモ帳',
      short: 'メモ帳',
      url: '', // 設置したら書く。例: 'https://example.com/memo-board/'
      description: '名前とメモを書き残す掲示板',
      note: '',
    },
  ],
};
