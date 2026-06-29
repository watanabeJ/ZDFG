import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const root = process.cwd();
const outputDir = path.join(root, "outputs");
await fs.mkdir(outputDir, { recursive: true });

const classified = JSON.parse(
  await fs.readFile(path.join(root, "analysis_output", "classified_records.json"), "utf8"),
);

const workbook = Workbook.create();
const detail = workbook.worksheets.add("分类明细");
const summary = workbook.worksheets.add("分类汇总");
const pending = workbook.worksheets.add("待确认");

const detailHeaders = [
  "全局序号",
  "来源表",
  "原行号",
  "模块",
  "标题",
  "描述",
  "备注",
  "分类",
  "判断依据",
  "优先级",
  "提出者",
  "解决者",
  "是否解决",
  "回归状态",
];

const get = (row, key) => row[key] ?? "";
const detailRows = classified.map((row) => [
  row["全局序号"],
  row["_sheet"],
  row["_excel_row"],
  get(row, "模块"),
  get(row, "标题"),
  get(row, "描述"),
  get(row, "备注"),
  row["分类"],
  row["判断依据"],
  get(row, "优先级"),
  get(row, "提出者"),
  get(row, "解决者"),
  get(row, "是否解决"),
  get(row, "回归状态"),
]);

detail.getRangeByIndexes(0, 0, 1, detailHeaders.length).values = [detailHeaders];
detail.getRangeByIndexes(1, 0, detailRows.length, detailHeaders.length).values = detailRows;
detail.tables.add(`A1:N${detailRows.length + 1}`, true, "ClassificationDetails");
detail.freezePanes.freezeRows(1);
detail.getRange("A1:N1").format = {
  fill: "#1F4E78",
  font: { bold: true, color: "#FFFFFF" },
};
detail.getRange(`A1:N${detailRows.length + 1}`).format.wrapText = true;
detail.getRange("A:A").format.columnWidth = 10;
detail.getRange("B:C").format.columnWidth = 10;
detail.getRange("D:D").format.columnWidth = 22;
detail.getRange("E:E").format.columnWidth = 52;
detail.getRange("F:G").format.columnWidth = 36;
detail.getRange("H:H").format.columnWidth = 12;
detail.getRange("I:I").format.columnWidth = 42;
detail.getRange("J:N").format.columnWidth = 14;
detail.getRange(`A1:N${detailRows.length + 1}`).format.borders = {
  preset: "inside",
  style: "thin",
  color: "#D9E2F3",
};
detail.showGridLines = false;

const categories = ["需求", "BUG", "待确认"];
const totalByCategory = Object.fromEntries(categories.map((c) => [c, 0]));
const bySheet = new Map();
const byModule = new Map();

for (const row of classified) {
  totalByCategory[row["分类"]] = (totalByCategory[row["分类"]] ?? 0) + 1;
  const sheet = row["_sheet"];
  if (!bySheet.has(sheet)) bySheet.set(sheet, Object.fromEntries(categories.map((c) => [c, 0])));
  bySheet.get(sheet)[row["分类"]] += 1;
  const module = row["模块"] || "（未填模块）";
  if (!byModule.has(module)) byModule.set(module, Object.fromEntries(categories.map((c) => [c, 0])));
  byModule.get(module)[row["分类"]] += 1;
}

const summaryRows = [
  ["分类", "数量"],
  ...categories.map((c) => [c, totalByCategory[c] ?? 0]),
  ["有效记录合计", classified.length],
  ["空白/无效行", 6],
];
summary.getRangeByIndexes(0, 0, summaryRows.length, 2).values = summaryRows;
summary.getRange("A1:B1").format = {
  fill: "#1F4E78",
  font: { bold: true, color: "#FFFFFF" },
};
summary.getRange("A1:B6").format.borders = { preset: "all", style: "thin", color: "#D9E2F3" };
summary.getRange("A:B").format.columnWidth = 18;

const sheetRows = [["来源表", "需求", "BUG", "待确认", "合计"]];
for (const [sheet, counts] of bySheet.entries()) {
  sheetRows.push([
    sheet,
    counts["需求"] ?? 0,
    counts["BUG"] ?? 0,
    counts["待确认"] ?? 0,
    categories.reduce((sum, c) => sum + (counts[c] ?? 0), 0),
  ]);
}
summary.getRangeByIndexes(0, 3, sheetRows.length, 5).values = sheetRows;
summary.getRange("D1:H1").format = {
  fill: "#1F4E78",
  font: { bold: true, color: "#FFFFFF" },
};
summary.getRange(`D1:H${sheetRows.length}`).format.borders = {
  preset: "all",
  style: "thin",
  color: "#D9E2F3",
};
summary.getRange("D:H").format.columnWidth = 14;

const moduleRows = [["模块", "需求", "BUG", "待确认", "合计"]];
for (const [module, counts] of [...byModule.entries()].sort((a, b) => {
  const at = categories.reduce((sum, c) => sum + (a[1][c] ?? 0), 0);
  const bt = categories.reduce((sum, c) => sum + (b[1][c] ?? 0), 0);
  return bt - at || a[0].localeCompare(b[0], "zh-Hans-CN");
})) {
  moduleRows.push([
    module,
    counts["需求"] ?? 0,
    counts["BUG"] ?? 0,
    counts["待确认"] ?? 0,
    categories.reduce((sum, c) => sum + (counts[c] ?? 0), 0),
  ]);
}
summary.getRangeByIndexes(8, 0, moduleRows.length, 5).values = moduleRows;
summary.getRange("A9:E9").format = {
  fill: "#5B9BD5",
  font: { bold: true, color: "#FFFFFF" },
};
summary.getRangeByIndexes(8, 0, moduleRows.length, 5).format.borders = {
  preset: "inside",
  style: "thin",
  color: "#D9E2F3",
};
summary.getRange("A:A").format.columnWidth = 30;
summary.getRange("B:E").format.columnWidth = 12;
summary.freezePanes.freezeRows(1);
summary.showGridLines = false;

const pendingRows = detailRows.filter((row) => row[7] === "待确认");
pending.getRangeByIndexes(0, 0, 1, detailHeaders.length).values = [detailHeaders];
if (pendingRows.length) {
  pending.getRangeByIndexes(1, 0, pendingRows.length, detailHeaders.length).values = pendingRows;
  pending.tables.add(`A1:N${pendingRows.length + 1}`, true, "PendingDetails");
}
pending.getRange("A1:N1").format = {
  fill: "#806000",
  font: { bold: true, color: "#FFFFFF" },
};
pending.getRange(`A1:N${pendingRows.length + 1}`).format.wrapText = true;
pending.getRange("A:A").format.columnWidth = 10;
pending.getRange("B:C").format.columnWidth = 10;
pending.getRange("D:D").format.columnWidth = 22;
pending.getRange("E:E").format.columnWidth = 52;
pending.getRange("F:G").format.columnWidth = 36;
pending.getRange("H:H").format.columnWidth = 12;
pending.getRange("I:I").format.columnWidth = 42;
pending.getRange("J:N").format.columnWidth = 14;
pending.freezePanes.freezeRows(1);
pending.showGridLines = false;

const preview = await workbook.render({
  sheetName: "分类汇总",
  autoCrop: "all",
  scale: 1,
  format: "png",
});
await fs.writeFile(
  path.join(outputDir, "classification_summary_preview.png"),
  new Uint8Array(await preview.arrayBuffer()),
);

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(path.join(outputDir, "企管法规信息系统问题分类结果.xlsx"));
