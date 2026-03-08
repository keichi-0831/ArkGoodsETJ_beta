/* 跨档案排表检索 */

        function archiveSearchEscapeHtml(text) {
            return String(text).replace(/[&<>'"]/g, char => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[char]));
        }

        function parseArchiveCreatedAt(slotName, slotData) {
            const fromData = slotData && (slotData.createdAt || slotData.updatedAt);
            if (fromData) {
                const d = new Date(fromData);
                if (!isNaN(d.getTime())) return d;
            }

            const shortNameMatch = /^([01]\d)([0-3]\d)([0-2]\d)([0-5]\d)$/.exec(String(slotName || '').trim());
            if (shortNameMatch) {
                const now = new Date();
                const year = now.getFullYear();
                const month = parseInt(shortNameMatch[1], 10) - 1;
                const day = parseInt(shortNameMatch[2], 10);
                const hour = parseInt(shortNameMatch[3], 10);
                const minute = parseInt(shortNameMatch[4], 10);
                const d = new Date(year, month, day, hour, minute, 0);
                if (!isNaN(d.getTime())) return d;
            }

            return null;
        }

        function formatArchiveDateForDisplay(dateObj) {
            if (!dateObj) return '未知（旧档案无建档时间）';
            return dateObj.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            }).replace(/\//g, '-');
        }

        function formatArchiveSearchQty(value) {
            const n = Number(value) || 0;
            if (Number.isInteger(n)) return String(n);
            return n.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
        }

        function getArchiveSearchItemLabel(tableName, rowData) {
            if (!rowData || typeof rowData !== 'object') return tableName;

            if (rowData.tier) {
                return rowData.customKind ? `${rowData.tier} - ${rowData.customKind}` : rowData.tier;
            }

            if (rowData.kind && rowData.charName) {
                return `${rowData.charName}-${rowData.kind}`;
            }

            if (rowData.kind) return rowData.kind;

            if (rowData.status) {
                const stickerName = rowData.charName || '未命名角色';
                return `${tableName}-${stickerName} (${rowData.status})`;
            }

            if (rowData.charName) return `${tableName}-${rowData.charName}`;

            return tableName;
        }

        function runTableSearch() {
            const inputEl = document.getElementById('table-search-input');
            const resultEl = document.getElementById('table-search-result');
            if (!inputEl || !resultEl) return;

            const targetId = (inputEl.value || '').trim();
            if (!targetId) {
                resultEl.innerHTML = '<p class="archive-search-empty">请输入要检索的ID（名字）。</p>';
                return;
            }

            const allSaves = JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
            const slotEntries = Object.entries(allSaves);

            if (slotEntries.length === 0) {
                resultEl.innerHTML = '<p class="archive-search-empty">没有找到任何档案数据。</p>';
                return;
            }

            const archiveMatches = [];

            slotEntries.forEach(([slotName, slotData]) => {
                if (!slotData || typeof slotData !== 'object' || !slotData.tables) return;

                const perItemTotals = {};
                let archiveTotal = 0;

                Object.entries(slotData.tables).forEach(([tableName, rows]) => {
                    if (!Array.isArray(rows)) return;

                    rows.forEach(rowData => {
                        const distributions = Array.isArray(rowData?.distribution) ? rowData.distribution : [];
                        let matchedQty = 0;

                        distributions.forEach(entry => {
                            const entryName = String(entry?.name || '').trim();
                            if (entryName !== targetId) return; // 精准文本匹配

                            const qty = parseFloat(entry?.quantity);
                            if (!isNaN(qty) && qty > 0) {
                                matchedQty += qty;
                            }
                        });

                        if (matchedQty <= 0) return;

                        const itemLabel = getArchiveSearchItemLabel(tableName, rowData);
                        perItemTotals[itemLabel] = (perItemTotals[itemLabel] || 0) + matchedQty;
                        archiveTotal += matchedQty;
                    });
                });

                if (archiveTotal <= 0) return;

                const createdAt = parseArchiveCreatedAt(slotName, slotData);
                const itemDetails = Object.entries(perItemTotals)
                    .sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'));

                archiveMatches.push({
                    slotName,
                    createdAt,
                    archiveTotal,
                    itemDetails
                });
            });

            archiveMatches.sort((a, b) => {
                if (a.createdAt && b.createdAt) return a.createdAt - b.createdAt;
                if (a.createdAt && !b.createdAt) return -1;
                if (!a.createdAt && b.createdAt) return 1;
                return a.slotName.localeCompare(b.slotName, 'zh-CN');
            });

            if (archiveMatches.length === 0) {
                resultEl.innerHTML = `<p class="archive-search-empty">未找到 ID「${archiveSearchEscapeHtml(targetId)}」在任何档案中的排表记录。</p>`;
                return;
            }

            let grandTotal = 0;
            archiveMatches.forEach(m => { grandTotal += m.archiveTotal; });

            const cardsHtml = archiveMatches.map(match => {
                const detailHtml = match.itemDetails
                    .map(([item, qty]) => `<li>${archiveSearchEscapeHtml(item)} × ${formatArchiveSearchQty(qty)}</li>`)
                    .join('');

                return `
                <div class="archive-search-card">
                    <h4>
                        <span>${archiveSearchEscapeHtml(match.slotName)}</span>
                        <span class="archive-search-count">总排表: ${formatArchiveSearchQty(match.archiveTotal)}</span>
                    </h4>
                    <div class="archive-search-meta">建档时间：${archiveSearchEscapeHtml(formatArchiveDateForDisplay(match.createdAt))}</div>
                    <ul class="archive-search-list">${detailHtml}</ul>
                </div>`;
            }).join('');

            resultEl.innerHTML = `
            <div class="archive-search-summary">
                检索ID：<strong>${archiveSearchEscapeHtml(targetId)}</strong>；命中档案：<strong>${archiveMatches.length}</strong> 个；
                总排表：<strong>${formatArchiveSearchQty(grandTotal)}</strong>
                （按档案建立时间先后排序）
            </div>
            <div class="archive-search-grid">${cardsHtml}</div>`;
        }

        document.addEventListener('DOMContentLoaded', () => {
            const inputEl = document.getElementById('table-search-input');
            if (!inputEl) return;
            inputEl.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    runTableSearch();
                }
            });
        });
