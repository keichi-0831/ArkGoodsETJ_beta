/* 基础 UI 交互 */

        function showTab(tabId) {
            document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
            document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
            document.getElementById(tabId).style.display = 'block';
            document.querySelector(`button[onclick="showTab('${tabId}')"]`).classList.add('active');
        }

        function showItemTab(tabKeyToShow) {
            document.querySelectorAll('.item-tab-content').forEach(c => c.style.display = 'none');
            document.querySelectorAll('.item-tab-button').forEach(b => b.classList.remove('active'));

            const tabContent = document.getElementById(`table-${tabKeyToShow}`);
            if (tabContent) tabContent.style.display = 'block';

            const tabButton = document.querySelector(`.item-tab-button[data-tab="${tabKeyToShow}"]`);
            if (tabButton) tabButton.classList.add('active');
        }

        function toggleBonus3() {
            const isEnabled = document.getElementById('enable-bonus3').checked;
            document.getElementById('bonus3-section').style.display = isEnabled ? 'block' : 'none';
            document.getElementById('bonus3-manual-section').style.display = isEnabled ? 'block' : 'none';
        }

        function addExtraDiscount() {
            const container = document.getElementById('extra-discounts');
            const div = document.createElement('div');
            div.className = 'input-group';
            div.innerHTML = `
        <label>备用折扣 (不填为1，优先计算)</label> 
        <input type="number" class="extra-discount-input" placeholder="例如: 0.98" step="0.01">
        <button type="button" class="remove-btn-text" onclick="this.parentElement.remove();">×</button>
    `;
            container.appendChild(div);
        }

        function addExtraCoupon() {
            const container = document.getElementById('extra-coupons');
            const div = document.createElement('div');
            div.className = 'input-group';
            div.innerHTML = `
        <label>备用券面额 (元)</label> 
        <input type="number" class="extra-coupon-input" placeholder="例如: 10" step="1">
        <button type="button" class="remove-btn-text" onclick="this.parentElement.remove();">×</button>
    `;
            container.appendChild(div);
        }

        function showExportOptions() { document.getElementById('export-options-modal').style.display = 'block'; }

        function hideExportOptions() { document.getElementById('export-options-modal').style.display = 'none'; }

        function showDataSyncModal() { document.getElementById('data-sync-modal').style.display = 'block'; }

        function hideDataSyncModal() { document.getElementById('data-sync-modal').style.display = 'none'; }

        function showTableSearchModal() {
            const modal = document.getElementById('table-search-modal');
            if (!modal) return;
            modal.style.display = 'block';

            const input = document.getElementById('table-search-input');
            if (input) {
                input.focus();
                input.select();
            }
        }

        function hideTableSearchModal() {
            const modal = document.getElementById('table-search-modal');
            if (!modal) return;
            modal.style.display = 'none';
        }

        /* 移动端：云端账号与同步面板折叠/展开 */
        function toggleAuthPanel() {
            const panel = document.querySelector('.auth-panel');
            if (!panel) return;
            const body = panel.querySelector('.auth-panel-body');
            if (!body) return;

            if (panel.classList.contains('collapsed')) {
                // 展开：先测量实际高度，再动画展开
                body.style.maxHeight = body.scrollHeight + 'px';
                body.style.opacity = '1';
                panel.classList.remove('collapsed');
                // 动画结束后移除 maxHeight 限制
                body.addEventListener('transitionend', function handler() {
                    body.style.maxHeight = 'none';
                    body.removeEventListener('transitionend', handler);
                });
            } else {
                // 折叠：先设置当前高度，再触发动画到0
                body.style.maxHeight = body.scrollHeight + 'px';
                // 强制回流
                body.offsetHeight;
                panel.classList.add('collapsed');
            }
        }

        /* 页面加载时：移动端默认折叠 auth-panel */
        (function initAuthPanelCollapse() {
            if (window.innerWidth <= 720) {
                const panel = document.querySelector('.auth-panel');
                if (panel) {
                    panel.classList.add('collapsed');
                    const body = panel.querySelector('.auth-panel-body');
                    if (body) {
                        body.style.maxHeight = '0';
                        body.style.opacity = '0';
                    }
                }
            }
        })();
