/*
 * 広場の設定ファイル
 * ふだん書き換えるのは、このファイルだけです。文字コードは UTF-8 のまま保存してください。
 *
 * id          … アドレスの末尾に付く名前（半角英数字）。例: .../plaza/#blog
 * building    … 建物の種類。blog / command / factory / map / chat / memo / news（1種類につき1つ）
 * name        … 看板と一覧に出る名前。'' のときは short、それも '' なら建物の種類の名前
 *               （blog=ブログ、command=司令部、factory=兵器工場、map=マップ管理、chat=チャット、memo=メモ帳、
 *                 news=ニュース局。news はスケート場の場所に建つ）
 * short       … 画面上部のメニューに出る短い名前。'' のときは name と同じ
 * url         … 埋め込むページのURL。'' のままにすると「準備中」になる
 * description … 一覧に出る説明
 * note        … ページを開いたとき上に出るひとこと（不要なら ''）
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
      url: 'https://example.com/1289Blog/index.html', // 設置したら書く。例: https://example.com/1289Blog/index.html
      description: '記事を読む・書く、移民申請',
      note: 'Discordログインは「新しいタブ」で開いてください',
    },
    {
      id: 'command',
      building: 'command',
      name: '王国ルール',
      short: '王国ルール',
      url: 'https://example.com/1289-rules/', // 王国ルールのページを置いた場所
      description: '#1289 のサーバールール',
      note: '',
    },
    {
      id: 'factory',
      building: 'factory',
      name: '', // 設置したら書く。例:  兵器工場 配置マップ
      short: '', // 設置したら書く。例:  兵器工場
      // 似たページが複数あるので、url ではなく choices に並べる（上から順にリストに出る）
      choices: [
        { name: '兵器工場 1', url: 'https://example.com/1289-Rin-heiki-Rg/' }, // 設置したら書く。例: https://example.com/1289-Rin-heiki-Rg/
        { name: '兵器工場 2', url: 'https://example.com/1289-000-heiki-Rg/' },
      ],
      description: '参戦者の登録と作戦配置',
      note: '',
    },
    {
      id: 'map',
      building: 'map',
      name: 'ステマップ管理ツール',
      short: 'ステマップ管理',
      url: 'https://example.com/1289-rental-station-manage/', // 設置したら書く。例: 'https://example.com/map/'
      description: '施設・ステーションの貸出状況と座標',
      note: '',
    },
    {
      id: 'chat',
      building: 'chat',
      name: 'チャット',
      short: 'チャット',
      url: 'https://example.com/chat-room/', // 設置したら書く。例: 'https://example.com/chat-board-p/'
      description: '世界チャットと同盟チャット',
      note: '',
    },
    {
      id: 'memo',
      building: 'memo',
      name: '', // 設置したら書く。例: 一言メモ帳
      short: '', //  設置したら書く。例: メモ帳
      url: '', // 設置したら書く。例: 'https://example.com/memo-board/'
      description: '名前とメモを書き残す掲示板',
      note: '',
    },
    {
      id: 'news',
      building: 'news', // スケート場の場所
      name: 'ニュース局',
      short: 'ニュース局',
      url: 'https://example.com/1289-news/', // ニュース局のページを置いた場所
      description: '日付ごとのニュース動画',
      note: '',
    },
  ],
};
