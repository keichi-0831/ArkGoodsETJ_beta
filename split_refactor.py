from pathlib import Path
import re


SRC = Path("app.legacy.v1.2.js")
OUT_DIR = Path("js")


def main() -> None:
    source = SRC.read_text(encoding="utf-8-sig")

    # 仅匹配原文件中的“顶层函数”（历史文件统一为 8 空格缩进）
    # 避免误匹配 setupAutocomplete 等函数体内的局部函数。
    func_re = re.compile(r"^ {8}function\s+([A-Za-z0-9_]+)\s*\(", re.M)
    matches = list(func_re.finditer(source))
    if not matches:
        raise RuntimeError("未在源文件中找到函数定义")

    preamble = source[: matches[0].start()]
    dom_marker = "document.addEventListener('DOMContentLoaded'"
    dom_idx = preamble.find(dom_marker)
    if dom_idx < 0:
        raise RuntimeError("未找到 DOMContentLoaded 初始化代码")

    state_part = preamble[:dom_idx].rstrip() + "\n"
    init_part = preamble[dom_idx:].rstrip() + "\n"

    blocks = {}
    for i, m in enumerate(matches):
        start = m.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(source)
        blocks[m.group(1)] = source[start:end].rstrip() + "\n\n"

    files = {
        "state.js": {
            "header": "/* 全局状态与配置 */\n\n",
            "body": state_part,
        },
        "ui.js": {
            "header": "/* 基础 UI 交互 */\n\n",
            "functions": [
                "showTab",
                "showItemTab",
                "toggleBonus3",
                "addExtraDiscount",
                "addExtraCoupon",
                "showExportOptions",
                "hideExportOptions",
                "showDataSyncModal",
                "hideDataSyncModal",
            ],
        },
        "qr.js": {
            "header": "/* 肾码图片相关 */\n\n",
            "functions": [
                "handleQrCodeUpload",
                "clearQrCodes",
                "saveQrCodes",
                "loadQrCodes",
            ],
        },
        "tables.js": {
            "header": "/* 排表与行编辑相关 */\n\n",
            "functions": [
                "generateTables",
                "populateTableRow",
                "addDynamicRow",
                "addDefaultSingleItems",
                "handleDistroInput",
                "addDistributionEntry",
                "removeDistributionEntry",
                "splitSticker",
                "mergeSticker",
                "splitBonusRow",
                "updateAllTablePrices",
                "updateRowPrice",
                "populateBonusTable",
                "getDistributionFromInputs",
                "calculatePageBill",
                "addNewCustomItemType",
                "removeDynamicItemType",
            ],
        },
        "calculator.js": {
            "header": "/* 计算器核心逻辑 */\n\n",
            "functions": [
                "getInputs",
                "updateItemConfigAndRecalculate",
                "updateCalculatorDisplay",
                "handleCharacterCountChangeAndCalc",
                "calculateAll",
                "calculateSingleItemTotal",
                "updateFinalPrices",
                "calculateOrderPlan",
                "displayOrderPlan",
                "updateBonusGapInfo",
            ],
        },
        "summary.js": {
            "header": "/* 汇总、余量与复制 */\n\n",
            "functions": [
                "calculateSummary",
                "updateAllRemainingQuantities",
                "updateRemainingTable",
                "copyToClipboard",
            ],
        },
        "persistence.js": {
            "header": "/* 存档与数据持久化 */\n\n",
            "functions": [
                "updateLastAutoSaveTimeDisplay",
                "saveData",
                "archiveData",
                "loadData",
                "clearDynamicItemTypesAndUI",
                "resetCurrentSlotData",
                "showLoadModal",
                "hideLoadModal",
                "loadSlot",
                "deleteSlot",
                "getFormattedDateTime",
                "exportAllDataAsJson",
                "handleJsonFileImport",
            ],
        },
        "export.js": {
            "header": "/* 导出（Excel）相关 */\n\n",
            "functions": [
                "downloadExcelWorkbook",
                "getCalculatorDataForExport",
                "getTablesDataForExport",
                "getSummaryDataForExport",
                "exportCalculatorData",
                "exportTablesData",
                "exportSummaryData",
                "exportAllData",
            ],
        },
        "autocomplete.js": {
            "header": "/* 自动补全 */\n\n",
            "body": "let allCharacterNames = new Set();\nlet allMemberNames = new Set();\nlet allKindNames = new Set();\n\n",
            "functions": ["updateNameCaches", "setupAutocomplete"],
        },
        "init.js": {
            "header": "/* 页面初始化 */\n\n",
            "body": init_part,
        },
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for filename, config in files.items():
        content = config.get("header", "")
        if config.get("body"):
            content += config["body"].rstrip() + "\n\n"
        for fn in config.get("functions", []):
            if fn not in blocks:
                raise RuntimeError(f"函数缺失: {fn}")
            content += blocks[fn]
        out = OUT_DIR / filename
        out.write_text(content.rstrip() + "\n", encoding="utf-8")

    # 将 app.js 变为入口说明，避免继续维护单体脚本
    Path("app.js").write_text(
        "/*\n"
        " * 原单体脚本已拆分，历史版本保留于 app.legacy.v1.2.js\n"
        " * 当前运行入口改为 index.html 中按顺序加载 js/*.js\n"
        " */\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
