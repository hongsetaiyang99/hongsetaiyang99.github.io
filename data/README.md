# 集团数据

| 文件 | 用途 |
| --- | --- |
| [members.json](members.json) | 贡献成员的姓名、小号、简介和团史链接 |
| [records.js](records.js) | 五个集团的白星战报，由[定时任务](../.github/workflows/results.yml)更新 |

## 添加或更新成员

在 `main` 分支编辑 [members.json](members.json)。一个对象对应一份档案。把下面的对象添加到数组末尾，并在前一项之后加一个英文逗号。
```json
{
  "id": "m067",
  "name": "显示名称",
  "aliases": ["曾用名", "小号名称"],
  "bio": "加入的时间，以及成员愿意公开的团内经历。"
}
```
选一个尚未使用的 id，并在更名时保留它，原有档案链接就能继续使用。没有别名时填 []，没有介绍时填空字符串。提交到 `main` 后，GitHub Pages 会重新发布，名录、搜索及 `member.html?id=m067` 会一起生效。

## 把成员和团史连起来

在 [集团简史](../content/history.html) 找到相应事件的 `<li id="…">`。例如，禾安代任白虹贯日首席这条记事的编号是 `rainbow-command`，在禾安的档案里添加下面的字段就能跳到这里。

```json
"history": [["rainbow-command", "代管白虹贯日"]]
```

团史中也可以用 `<a class="profile-ref" href="member.html?id=m030">禾安</a>` 链接回个人档案。用实际成员的编号替换 `m030`。
