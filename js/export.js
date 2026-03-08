/* 导出（Excel）相关 */

        function downloadExcelWorkbook(workbook, fileName) {
            if (typeof XLSX === 'undefined') { alert("错误：Excel导出库 (SheetJS) 未加载。"); return; }
            try { XLSX.writeFile(workbook, fileName); }
            catch (error) { console.error("导出Excel时发生错误:", error); alert("导出Excel失败，详情请查看控制台。"); }
        }

        function getCalculatorDataForExport() {
            const data = [['项目', '值/状态']];
            const sections = document.querySelectorAll('#calculator-section .calc-section');
            sections.forEach(section => {
                const header = section.querySelector('h3');
                if (header) {
                    let headerText = header.textContent.trim();
                    const tooltipTrigger = header.querySelector('.tooltip-trigger');
                    if (tooltipTrigger) {
                        headerText = headerText.replace(tooltipTrigger.textContent, '').trim();
                    }
                    data.push([`【${headerText}】`, '']);
                }

                if (header && header.textContent.includes("本次开谷")) {
                    Object.keys(itemTypes).forEach(typeKey => {
                        const itemConfig = itemTypes[typeKey];
                        if (itemConfig.isDynamicTabContent) return;

                        const idPrefix = itemConfig.id_prefix;
                        const nameLabelElement = document.getElementById(`${idPrefix}-price-label`);
                        const nameLabel = nameLabelElement ? nameLabelElement.textContent.split(' - ')[0] : itemConfig.key;
                        const priceVal = document.getElementById(`${idPrefix}-price-display`)?.textContent;
                        const setsVal = document.getElementById(`${idPrefix}-sets-display`)?.textContent;
                        if (priceVal !== undefined) data.push([`${nameLabel} - 价格`, priceVal]);
                        if (setsVal !== undefined) data.push([`${nameLabel} - ${itemConfig.setsLabel || (itemConfig.hasSets ? '配数' : '')}`, setsVal]);
                    });
                }

                section.querySelectorAll('.input-group').forEach(group => {
                    const labelEl = group.querySelector('label');
                    const inputEls = group.querySelectorAll('input[type="number"], input[type="text"], input[type="checkbox"]');

                    let isHandledDisplayField = false;
                    if (labelEl && labelEl.id) {
                        Object.values(itemTypes).forEach(cfg => {
                            if (!cfg.isDynamicTabContent && (labelEl.id === `${cfg.id_prefix}-price-label` || labelEl.id === `${cfg.id_prefix}-sets-label`)) {
                                isHandledDisplayField = true;
                            }
                        });
                    }
                    if (isHandledDisplayField) return;

                    if (labelEl && inputEls.length === 1) {
                        const inputEl = inputEls[0];
                        let labelText = labelEl.textContent.trim();
                        if (labelEl.contains(inputEl)) {
                            const tempLabel = labelEl.cloneNode(true);
                            tempLabel.querySelectorAll('input').forEach(inp => inp.remove());
                            labelText = tempLabel.textContent.trim();
                        }
                        data.push([labelText, inputEl.type === 'checkbox' ? (inputEl.checked ? '是' : '否') : inputEl.value]);
                    } else if (labelEl && group.textContent.includes('每满') && group.textContent.includes('减')) {
                        const inputsInGroup = group.querySelectorAll('input[type="number"]');
                        if (inputsInGroup.length === 2) data.push([labelEl.textContent.trim(), `每满 ${inputsInGroup[0].value} 减 ${inputsInGroup[1].value}`]);
                    }
                });
                section.querySelectorAll('#extra-discounts .input-group, #extra-coupons .input-group').forEach(group => {
                    const labelEl = group.querySelector('label');
                    const inputEl = group.querySelector('.extra-discount-input, .extra-coupon-input');
                    if (labelEl && inputEl) data.push([labelEl.textContent.trim(), inputEl.value]);
                });
                section.querySelectorAll('p').forEach(p => {
                    const textContent = p.textContent.trim();
                    const valueEl = p.querySelector('.result-field, .final-result');
                    if (valueEl) {
                        let labelText = '';
                        const nameSpan = p.querySelector('span[id$="-name-display"]');
                        if (nameSpan) {
                            labelText = nameSpan.textContent.trim() + textContent.substring(textContent.indexOf(nameSpan.textContent) + nameSpan.textContent.length, textContent.indexOf(valueEl.textContent)).trim().replace(/:$/, '');
                        } else {
                            labelText = textContent.substring(0, textContent.indexOf(valueEl.textContent)).trim().replace(/:$/, '');
                        }
                        if (labelText && !labelText.startsWith("具体参数在对应的排表处修改")) data.push([labelText, valueEl.textContent.trim()]);
                    }
                    else if (p.classList.contains('info-text') && p.id === 'bonus-gap-info' && textContent) data.push(['凑单建议', textContent]);
                });
            });
            const orderPlanOutput = document.getElementById('order-plan-output');
            if (orderPlanOutput && orderPlanOutput.textContent.trim() !== "请先填写上方信息，然后点击按钮生成方案...") {
                data.push(['【下单方案】', '---']);
                orderPlanOutput.textContent.split('\n').forEach(line => {
                    const trimmedLine = line.trim();
                    if (trimmedLine) {
                        if (trimmedLine.startsWith('---') && trimmedLine.endsWith('---')) data.push([trimmedLine, '']);
                        else if (trimmedLine.includes(':')) { const parts = trimmedLine.split(':'); data.push([parts[0].trim(), parts.slice(1).join(':').trim()]); }
                        else data.push(['', trimmedLine]);
                    }
                });
            }
            return data;
        }

        function getTablesDataForExport() {
            const allSheetsData = {};

            orderedTypesForTabs.forEach(typeKey => {
                const itemConfig = itemTypes[typeKey];
                const currentItemName = itemConfig.key;
                const sheetExportName = `排表-${currentItemName}`;

                const sheetData = [];

                if (!itemConfig.isDynamicTabContent) {
                    const configHeader = document.querySelector(`#table-${typeKey} .item-config-header`);
                    if (configHeader) {
                        sheetData.push(['配置项', '值']);
                        configHeader.querySelectorAll('.input-group').forEach(group => {
                            const labelEl = group.querySelector('label');
                            const inputEl = group.querySelector('input');
                            if (labelEl && inputEl) {
                                sheetData.push([labelEl.textContent, inputEl.value]);
                            }
                        });
                        sheetData.push([]);
                    }
                }

                const table = document.getElementById(`data-table-${typeKey}`);
                if (!table) return;

                const finalHeaderRow = [];
                let distributionHeaderOriginalIndex = -1;
                table.querySelectorAll('thead th').forEach((th, index) => {
                    const thText = th.textContent.replace(/<span.*<\/span>/g, '').trim();
                    if (thText === '排表') { finalHeaderRow.push('分配给', '数量'); distributionHeaderOriginalIndex = index; }
                    else finalHeaderRow.push(thText);
                });
                sheetData.push(finalHeaderRow);
                table.querySelectorAll('tbody tr').forEach(row => {
                    const cells = Array.from(row.cells);
                    const rowDataPrefix = []; const rowDataSuffix = []; let currentDistributionEntries = [];
                    cells.forEach((td, cellIndex) => {
                        if (td.classList.contains('distribution-cell')) {
                            td.querySelectorAll('.dist-entry').forEach(entry => {
                                const name = entry.querySelector('.dist-name').value.trim();
                                const quantity = entry.querySelector('.dist-quantity').value.trim();
                                if (name || (quantity && quantity !== "0")) currentDistributionEntries.push({ name, quantity });
                            });
                        } else {
                            let cellValue = '';
                            const input = td.querySelector('input[type="text"], input[type="number"]');
                            if (input) cellValue = input.value;
                            else if (td.classList.contains('sticker-status') || td.classList.contains('avg-price') || td.classList.contains('final-price') || td.classList.contains('remaining-quantity')) cellValue = td.textContent.trim();
                            else { let textContent = td.cloneNode(true); textContent.querySelectorAll('button, span.warning-text').forEach(el => el.remove()); cellValue = textContent.textContent.trim(); }

                            if (distributionHeaderOriginalIndex === -1 || cellIndex < distributionHeaderOriginalIndex) {
                                rowDataPrefix.push(cellValue);
                            } else if (cellIndex > distributionHeaderOriginalIndex) {
                                rowDataSuffix.push(cellValue);
                            }
                        }
                    });
                    if (currentDistributionEntries.length > 0) {
                        currentDistributionEntries.forEach(distEntry => sheetData.push([...rowDataPrefix, distEntry.name, distEntry.quantity, ...rowDataSuffix]));
                    } else {
                        const emptyDist = (distributionHeaderOriginalIndex !== -1) ? ['', ''] : [];
                        sheetData.push([...rowDataPrefix, ...emptyDist, ...rowDataSuffix]);
                    }
                });
                allSheetsData[sheetExportName] = sheetData;
            });
            return allSheetsData;
        }

        function getSummaryDataForExport() {
            const sheets = {};
            const placeholderText = "点击按钮计算..."; const emptyTableMsg = "请先在各分表中填写排表信息。";
            const billOutputEl = document.getElementById('total-bill-output');
            const billOutputText = billOutputEl ? ((billOutputEl.dataset && billOutputEl.dataset.plainText) ? billOutputEl.dataset.plainText : billOutputEl.textContent) : placeholderText;
            const billData = [['团员', '金额 (元)']];
            if (billOutputText.trim() !== placeholderText && billOutputText.trim() !== emptyTableMsg && billOutputText.trim() !== "") {
                billOutputText.split('\n').forEach(line => {
                    line = line.trim();
                    if (line && line.includes(':')) { const parts = line.split(':'); const name = parts[0].trim(); const amountText = parts.slice(1).join(':').replace('元', '').trim(); billData.push([name, parseFloat(amountText) || 0]); }
                });
            }
            sheets["总肾表"] = billData;
            const itemsOutputEl = document.getElementById('total-items-output');
            const itemsOutputText = itemsOutputEl ? ((itemsOutputEl.dataset && itemsOutputEl.dataset.plainText) ? itemsOutputEl.dataset.plainText : itemsOutputEl.textContent) : placeholderText;
            const itemsData = [['团员', '物品', '数量']];
            if (itemsOutputText.trim() !== placeholderText && itemsOutputText.trim() !== emptyTableMsg && itemsOutputText.trim() !== "") {
                let currentPerson = null;
                itemsOutputText.split('\n').forEach(line => {
                    line = line.trim();
                    if (line.startsWith('--- ') && line.endsWith(' ---')) currentPerson = line.substring(4, line.length - 4).trim();
                    else if (currentPerson && line) { const parts = line.split(' x '); const itemName = parts[0].trim(); const quantityText = parts.length > 1 ? parts[1].trim() : '1'; itemsData.push([currentPerson, itemName, parseInt(quantityText, 10) || 1]); }
                });
            }
            sheets["总排表"] = itemsData;
            const checkData = [['项目', '值']];
            document.querySelectorAll('#check-total-output p').forEach(p => {
                let text = p.textContent.trim();
                const span = p.querySelector('span.result-field');
                if (span) { const label = text.substring(0, text.indexOf(span.textContent)).trim().replace(/:$/, ''); checkData.push([label, parseFloat(span.textContent) || 0]); }
                else if (p.id === 'check-diff' && text) checkData.push(['核对信息', text]);
            });
            sheets["肾额核对"] = checkData;
            return sheets;
        }

        function exportCalculatorData() {
            const calcData = getCalculatorDataForExport();
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet(calcData);
            const colWidths = calcData.reduce((acc, row) => { row.forEach((cell, i) => { const len = cell ? String(cell).length : 0; acc[i] = Math.max(acc[i] || 10, len + 2); }); return acc; }, []);
            ws['!cols'] = colWidths.map(w => ({ wch: Math.min(w, 50) }));
            XLSX.utils.book_append_sheet(wb, ws, "计算器数据");
            downloadExcelWorkbook(wb, `开谷一体机-计算器.xlsx`);
        }

        function exportTablesData() {
            const sheetsData = getTablesDataForExport();
            const wb = XLSX.utils.book_new();
            for (const sheetName in sheetsData) {
                const ws = XLSX.utils.aoa_to_sheet(sheetsData[sheetName]);
                if (sheetsData[sheetName].length > 0) {
                    const colWidths = sheetsData[sheetName].reduce((acc, row) => { row.forEach((cell, i) => { const len = cell ? String(cell).length : 0; acc[i] = Math.max(acc[i] || 8, len + 1); }); return acc; }, []);
                    ws['!cols'] = colWidths.map(w => ({ wch: Math.min(w, 40) }));
                }
                XLSX.utils.book_append_sheet(wb, ws, sheetName);
            }
            downloadExcelWorkbook(wb, `开谷一体机-排表.xlsx`);
        }

        function exportSummaryData() {
            calculateSummary();
            const sheetsData = getSummaryDataForExport();
            const wb = XLSX.utils.book_new();
            for (const sheetName in sheetsData) {
                const ws = XLSX.utils.aoa_to_sheet(sheetsData[sheetName]);
                if (sheetsData[sheetName].length > 0) {
                    const colWidths = sheetsData[sheetName].reduce((acc, row) => { row.forEach((cell, i) => { const len = cell ? String(cell).length : 0; acc[i] = Math.max(acc[i] || 10, len + 2); }); return acc; }, []);
                    ws['!cols'] = colWidths.map(w => ({ wch: Math.min(w, 50) }));
                }
                XLSX.utils.book_append_sheet(wb, ws, sheetName);
            }
            downloadExcelWorkbook(wb, `开谷一体机-肾表.xlsx`);
        }

        function exportAllData() {
            const wb = XLSX.utils.book_new();
            const calcData = getCalculatorDataForExport();
            const wsCalc = XLSX.utils.aoa_to_sheet(calcData);
            const calcColWidths = calcData.reduce((acc, row) => { row.forEach((cell, i) => { const len = cell ? String(cell).length : 0; acc[i] = Math.max(acc[i] || 10, len + 2); }); return acc; }, []);
            wsCalc['!cols'] = calcColWidths.map(w => ({ wch: Math.min(w, 50) }));
            XLSX.utils.book_append_sheet(wb, wsCalc, "计算器数据");

            const tablesSheetsData = getTablesDataForExport();
            for (const sheetName in tablesSheetsData) {
                const wsTable = XLSX.utils.aoa_to_sheet(tablesSheetsData[sheetName]);
                if (tablesSheetsData[sheetName].length > 0) {
                    const tableColWidths = tablesSheetsData[sheetName].reduce((acc, row) => { row.forEach((cell, i) => { const len = cell ? String(cell).length : 0; acc[i] = Math.max(acc[i] || 8, len + 1); }); return acc; }, []);
                    wsTable['!cols'] = tableColWidths.map(w => ({ wch: Math.min(w, 40) }));
                }
                XLSX.utils.book_append_sheet(wb, wsTable, sheetName);
            }

            calculateSummary();
            const summarySheetsData = getSummaryDataForExport();
            for (const sheetName in summarySheetsData) {
                const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetsData[sheetName]);
                if (summarySheetsData[sheetName].length > 0) {
                    const summaryColWidths = summarySheetsData[sheetName].reduce((acc, row) => { row.forEach((cell, i) => { const len = cell ? String(cell).length : 0; acc[i] = Math.max(acc[i] || 10, len + 2); }); return acc; }, []);
                    wsSummary['!cols'] = summaryColWidths.map(w => ({ wch: Math.min(w, 50) }));
                }
                XLSX.utils.book_append_sheet(wb, wsSummary, sheetName);
            }
            downloadExcelWorkbook(wb, `开谷一体机-全部数据.xlsx`);
        }
