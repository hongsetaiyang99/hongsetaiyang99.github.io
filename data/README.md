# 集团数据

| 文件 | 用途 |
| --- | --- |
| [members.json](members.json) | 贡献成员的姓名、小号、简介和团史链接 |
| [records.js](records.js) | 五个集团的白星战报，由[定时任务](../.github/workflows/results.yml)更新 |

## 添加或更新成员

在 `main` 分支编辑 [members.json](members.json)。一个对象对应一份档案。把下面的对象添加到数组末尾，并在前一项之后加一个英文逗号。
```json
{
  "id": "m087",
  "name": "显示名称",
  "aliases": ["曾用名", "小号名称"],
  "groups": ["红色太阳", "白虹贯日"],
  "groupNote": "说明两个账号分别在哪个团活动。",
  "contributions": ["主团白星", "分团量子星"],
  "bio": "加入的时间，以及成员愿意公开的团内经历。"
}
```
选一个尚未使用的 id，并在更名时保留它，原有档案链接就能继续使用。没有别名时填 []，没有介绍时填空字符串。提交到 `main` 后，GitHub Pages 会重新发布，名录、搜索及 `member.html?id=m087` 会一起生效。

## 填写进度与集团分组

- 名录按 `contributions` 自动显示「贡献已填写」或「贡献待填写」。只知道入团时间或名字时，留空数组 `[]`，仍可填写 `bio`。
- `groups` 记录参与过的集团，包括历史贡献。第一项是未标职务时的名录归属，请填写「红色太阳」或「白虹贯日」。用 `groupNote` 说明账号归属。
- `aliases` 收录公开的曾用名与其他账号。名录搜索会自动忽略藏文装饰和标点。旧拼写可放在不直接显示的 `searchNames` 数组。有待证实的更名可在 `nameNote` 里注明。

## 把成员和团史连起来

在 [集团简史](../content/history.html) 找到相应事件的 `<li id="…">`。例如，禾安代任白虹贯日首席这条记事的编号是 `rainbow-command`，在禾安的档案里添加下面的字段就能跳到这里。

```json
"history": [["rainbow-command", "代管白虹贯日"]]
```

团史中也可以用 `<a class="profile-ref" href="member.html?id=m030">禾安</a>` 链接回个人档案。用实际成员的编号替换 `m030`。

## 账号与职务

名录只按红色太阳、白虹贯日分栏。每个标明职务的账号有独立卡片，点击进入同一人的档案。未注明职务时省略 `service`，保留一张档案卡。合并重复档案时把旧编号放进 `formerIds` 数组，旧链接就能继续使用。

```json
"service": {"group":"白虹贯日","role":"首席干事","account":"移民尊者"},
"otherServices": [{"group":"红色太阳","role":"干事"}]
```

`account` 默认使用档案主名。`role` 填「首席干事」「干事」「高级成员」或「成员」，依次对应透明图标文件 `assets/art/ranks.webp` 中的四枚图标。飘带默认显示「现役」，可在对应账号内添加 `"state":"留念"`、`"state":"退游"`、`"state":"淡游"` 或 `"state":"曾任"`。职务和贡献填写进度互相独立。
