# libリファレンス

対象: 広場メニュー v0.1.2 / 作成日: 2026-12-21

関連: [[work/wos/10_広場メニュー/_old/v0.1.2/docs/設計書|設計書]]

## 1. libの中身

| ファイル | 内容 |
| --- | --- |
| `three.plaza.min.js` | 立体表示ライブラリ three.js から、広場で使う部分だけを1つにまとめたもの |
| `three.LICENSE.txt` | three.js のライセンス(MIT)。配布の条件なので消さない |

| 項目 | 値 |
| --- | --- |
| 元のライブラリ | three.js 0.170.0(r170) |
| 大きさ | 526,874バイト(gzip圧縮時は約135KB) |
| 使い方 | `<script>` で読み込むと `THREE` という名前で使える |
| 必要な環境 | WebGL 2 が動くブラウザ |
| SHA-256 | `c1ba321eb7f386a3e449f1d0704edb56ddc331b795fc3e2b4330bb07b08b21ae` |

圧縮済みなので、直接は編集しない。配布されている three.js をそのまま使わないのは、ES モジュール形式のため、`index.html` を直接開いたときに読み込めないから。

**ここにない機能は使えない。** `THREE.TorusKnotGeometry` のように一覧にない名前を使うとエラーになる。必要なら4章の手順で足す。

## 2. THREE に入っている機能

「使用」は v0.1.2 のコードで使っている場所。`scene.js` の中では `THREE` を `T` と書いている。引数は主なものだけを載せた。詳しくは公式資料(https://threejs.org/docs/ 、英語)にある。ただし、公式資料は新しい版の説明なので、0.170.0 と違うことがある。

### 土台

| 名前 | 役割 | 使用 |
| --- | --- | --- |
| `Scene()` | 表示する物をすべて入れる入れ物。`background` で背景色 | `createPlaza` |
| `Group()` | 部品をまとめる。まとめて動かしたり回したりできる | 建物、人、火など |
| `Mesh(形, 材質)` | 形と材質を合わせた、目に見える1つの物 | `add` ほか |
| `OrthographicCamera(左, 右, 上, 下, 手前, 奥)` | 遠近感のないカメラ | `createPlaza` |
| `WebGLRenderer({ canvas, antialias })` | canvas に描く。`render(scene, camera)` で1回描画 | `createPlaza` |

`Scene`、`Group`、`Mesh` に共通の主な項目:

| 項目 | 内容 |
| --- | --- |
| `position.set(x, y, z)` | 位置 |
| `rotation.set(x, y, z)` | 向き。単位はラジアン(180° = `Math.PI`) |
| `scale.set(x, y, z)`、`scale.setScalar(s)` | 大きさの倍率 |
| `add(物)`、`removeFromParent()` | 中に入れる、外す |
| `visible` | 表示するか |
| `castShadow`、`receiveShadow` | 影を落とすか、受けるか |
| `userData` | 自由に使えるメモ欄。広場では `page` `torch` `live` を入れる |

### 形

中心が原点になる。

| 名前 | 形 | 使用 |
| --- | --- | --- |
| `BoxGeometry(幅, 高さ, 奥行)` | 箱 | `box`(角丸なしのとき) |
| `RoundedBoxGeometry(幅, 高さ, 奥行, 分割, 角の半径)` | 角の丸い箱 | `box` |
| `CylinderGeometry(上半径, 下半径, 高さ, 分割)` | 円柱。分割を8にすると八角柱 | `cyl`、スケート場 |
| `ConeGeometry(半径, 高さ, 分割)` | 円すい。分割を4にすると四角すい | `cone` |
| `SphereGeometry(半径, 横分割, 縦分割, …)` | 球。続く引数で半球にもできる | `ball`、帽子、火 |
| `TorusGeometry(半径, 太さ, 断面分割, 周分割)` | 輪 | `ring` |
| `PlaneGeometry(幅, 高さ)` | 平らな板 | `decal`、海 |
| `CircleGeometry(半径, 分割)` | 円板 | 虫めがね |
| `ExtrudeGeometry(輪郭, { depth, bevelEnabled })` | 輪郭に厚みを付けた形。原点から +z へ伸びる | 歯車、吹き出し、船、羽根 |
| `Shape()` | 輪郭。`moveTo` `lineTo` `quadraticCurveTo` で描く | `ExtrudeGeometry` と組で使用 |
| `CapsuleGeometry(半径, 長さ)` | カプセル形 | 未使用 |
| `BufferGeometry()` | 点の座標から自分で作る形 | 雪、花火 |
| `BufferAttribute(配列, 3)` | 上に渡す座標データ。変えたら `needsUpdate = true` | 雪、花火 |

### 材質と画像

| 名前 | 役割 | 使用 |
| --- | --- | --- |
| `MeshStandardMaterial({ … })` | 光と影の付く材質 | ほぼすべて |
| `MeshBasicMaterial({ … })` | 光の影響を受けない材質 | 火 |
| `PointsMaterial({ size, color, map })` | 点の材質 | 雪、花火 |
| `Points(形, 材質)` | 点の集まり | 雪、花火 |
| `CanvasTexture(canvas)` | canvas に描いた絵を画像として貼る | `decal`、雪の粒 |
| `Color(色)` | 色 | 背景 |

`MeshStandardMaterial` でよく使う項目:

| 項目 | 内容 |
| --- | --- |
| `color` | 色 |
| `roughness` | ざらつき。0でつるつる、1でつや消し。広場の標準は0.55 |
| `metalness` | 金属らしさ(0〜1) |
| `emissive`、`emissiveIntensity` | 自分で光る色と強さ |
| `transparent`、`opacity` | 透明にするか、その濃さ |
| `map` | 貼る画像 |
| `side` | 裏面も描くなら `DoubleSide` |

### 光

| 名前 | 役割 | 使用 |
| --- | --- | --- |
| `HemisphereLight(空の色, 地面の色, 強さ)` | 全体を照らすやわらかい光 | 強さ0.95 |
| `DirectionalLight(色, 強さ)` | 太陽のような光。影を作る | 強さ1.75 |
| `PMREMGenerator(renderer)` | 映り込み用の画像を作る | `createPlaza` |
| `RoomEnvironment()` | 映り込みの元になる仮想の部屋 | 強さ0.3 |

白く飛ぶときは、この3つの強さを下げる。

### 計算と判定

| 名前 | 役割 | 使用 |
| --- | --- | --- |
| `Vector2(x, y)`、`Vector3(x, y, z)` | 平面と立体の座標。`Vector3` の `project(camera)` で画面上の位置になる | クリック判定、看板 |
| `Raycaster()` | 画面の1点から線を伸ばし、当たった物を手前から順に返す | `app.js` の `pick` |
| `mergeGeometries(形の配列)` | 複数の形を1つにする。頂点データの種類をそろえておく | `bake` |

### 定数

| 名前 | 意味 | 使用 |
| --- | --- | --- |
| `PCFSoftShadowMap` | 影のふちをぼかす方式 | `createPlaza` |
| `SRGBColorSpace` | 画像の色を正しく表示する指定 | `decal` |
| `DoubleSide` | 両面を描く | 司令部のアンテナ |
| `AdditiveBlending` | 重なるほど明るくする合成 | 未使用 |

## 3. scene.js の部品関数

`THREE` を直接使うより短く書けるようにした関数。建物を作るときは、ほとんどこれだけで足りる。`scene.js` の中だけで使える。

共通の約束:

- `g` は入れ先の `Group`。`x, y, z` は区画の中心から測る
- `色` には `C.red` のような色の名前、`'#ff0000'`、または `mat()` `glow()` の結果を渡す
- ⬇ の付いた関数は `y` が**底面**の高さ。付いていないものは**中心**の高さ

### 形を作る

作った `Mesh` を返すので、続けて `.rotation.y = …` のように書ける。

| 関数 | 作る物 |
| --- | --- |
| `box(g, 幅, 高さ, 奥行, 色, x, y, z, 角の丸み)` ⬇ | 箱。丸みは省略すると0.18、0で角あり |
| `cyl(g, 上半径, 下半径, 高さ, 色, x, y, z, 分割)` ⬇ | 円柱。分割は省略すると28 |
| `cone(g, 半径, 高さ, 色, x, y, z, 分割)` ⬇ | 円すい。分割は省略すると24 |
| `ball(g, 半径, 色, x, y, z)` | 球 |
| `ring(g, 半径, 太さ, 色, x, y, z)` | 輪。最初は立っている |
| `add(g, 形, 色, x, y, z)` | 任意の形を置く。上の関数の元 |

### 色と材質

| 関数 | 内容 |
| --- | --- |
| `mat(色, { … })` | 材質を作る。同じ指定なら使い回す |
| `glow(色, 強さ)` | 光って見える材質。強さは省略すると0.8 |

```js
box(g, 2, 2, 0.3, glow('#ffd76a', 0.45), 0, 1.6, 4);   // 明かりのついた窓
```

`mat()` の材質は、同じ指定の部品すべてで共有される。あとから1つだけ色を変えたいときは、`new T.MeshStandardMaterial()` で別に作る。

### 絵と文字を貼る

`decal(g, 幅, 高さ, 面, x, y, z, 描く関数, 材質の指定)`

- 面は `'z'`(画面の左を向く壁)、`'x'`(右を向く壁)、`'y'`(上面)
- 位置は絵の中心。壁より少し外側に置かないと、ちらついたり隠れたりする
- 描く関数は `(c, w, h) => { … }`。`c` はcanvasの2D描画で、左上が (0, 0)、単位は広場の長さと同じ

描く関数の中では、次の2つも使える。

| 関数 | 内容 |
| --- | --- |
| `text(c, 文字, x, y, 大きさ, 色, そろえ)` | 文字。位置は中央が基準 |
| `rect(c, x, y, 幅, 高さ, 色, 角の丸み)` | 四角。位置は左上が基準 |

```js
decal(g, 6, 2, 'z', 0, 3, 4.1, (c, w, h) => {
  rect(c, 0, 0, w, h, C.cream, 0.2);
  text(c, '売店', w / 2, h / 2, 1.3, C.redDark);
});
```

### 小物

| 関数 | 作る物 |
| --- | --- |
| `tree(g, x, z, 大きさ, y)` | 雪の積もった木 |
| `person(g, x, z, 番号, y, 向き)` | 人。番号で服と帽子の色が決まる |
| `snowman(g, x, z, 大きさ)` | 雪だるま |
| `crate(g, x, z, 大きさ, y)` | 木箱 |
| `lamp(g, x, z)` | 街灯 |
| `barrier(g, x, z, 横向き)` | 準備中の柵 |
| `flame(g, x, y, z, 大きさ)` | 火。作っただけでは揺れない(下の注意) |

`flame` を揺らすには、`createPlaza` の `fires` に入れる。建物の中に置いた火は自動では入らない。

### まとめる・動かす

| 関数 | 内容 |
| --- | --- |
| `live(部品)` | 「動く部品」の印を付ける。結合の対象から外れ、影も落とさなくなる |
| `bake(g)` | 印のない部品を材質ごとに結合する。建物には `createPlaza` が自動で行うので、自分で呼ぶ必要はない |

`bake` のあとは元の部品がなくなるため、動かしたい物は先に `live()` に渡す。`decal` で貼った絵は結合されないが、付けた先の部品と一緒に動かすなら、部品ごと `live()` に渡す。

## 4. libを作り直す

機能を足すときや、three.js を新しくするときだけ行う。Node.js が必要。

1. Vaultの外に作業フォルダを作り、次の内容を `entry.js` として保存する。機能を足すときは、`{ }` の中に名前を加える

   ```js
   export {Scene,OrthographicCamera,WebGLRenderer,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,BoxGeometry,CylinderGeometry,ConeGeometry,SphereGeometry,TorusGeometry,PlaneGeometry,CircleGeometry,CapsuleGeometry,ExtrudeGeometry,Shape,CanvasTexture,Color,Vector2,Vector3,Raycaster,HemisphereLight,DirectionalLight,Points,PointsMaterial,BufferGeometry,BufferAttribute,PMREMGenerator,PCFSoftShadowMap,SRGBColorSpace,DoubleSide,AdditiveBlending} from 'three';
   export {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
   export {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
   export {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
   ```

2. 作業フォルダでコマンドプロンプトかターミナルを開き、順に実行する

   ```
   npm init -y
   npm install --save-exact three@0.170.0 esbuild@0.28.2
   npx esbuild entry.js --bundle --minify --format=iife --global-name=THREE --legal-comments=inline --charset=utf8 --outfile=three.plaza.min.js
   ```

3. できた `three.plaza.min.js` を `web/lib/` に上書きする
4. `node_modules/three/LICENSE` を `web/lib/three.LICENSE.txt` に上書きする
5. `index.html` の `three.plaza.min.js?v=0.1.1` の数字を変える
6. 広場を開き、設計書13章の項目を確認する

2026-12-21 に同じ手順で作り直し、今のファイルと完全に一致することを確認した。

three.js の版を上げると、明るさや影の見え方、機能の名前が変わることがある。困っていなければ 0.170.0 のままでよい。上げるときは、今の `lib` を残しておく。
