/* Supabase 登录与云端同步 */

        const SUPABASE_URL = 'https://oiunoylycuvxqfeosvxt.supabase.co';
        const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pdW5veWx5Y3V2eHFmZW9zdnh0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4MDA3MzgsImV4cCI6MjA4ODM3NjczOH0.QGr_gOZU1jQ5Tz0Ma7TCfk1x64eSHbvRcJCFx0kcjgo';

        let supabaseClient = null;
        let currentUser = null;

        if (window.supabase && typeof window.supabase.createClient === 'function') {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        } else {
            console.error('Supabase SDK 加载失败。');
        }

        async function initSupabaseAuth() {
            if (!supabaseClient) return;

            const { data, error } = await supabaseClient.auth.getSession();
            if (error) {
                console.error('获取 Supabase 会话失败:', error);
            }

            currentUser = data?.session?.user || null;
            updateAuthStatusUI();

            supabaseClient.auth.onAuthStateChange((event, session) => {
                currentUser = session?.user || null;
                updateAuthStatusUI();
                console.log('Supabase 登录状态变化:', event, currentUser?.email || '未登录');
            });
        }

        function updateAuthStatusUI() {
            const statusEl = document.getElementById('auth-status');
            if (!statusEl) return;

            if (currentUser) {
                statusEl.textContent = `云端状态：已登录 ${currentUser.email}`;
            } else {
                statusEl.textContent = '云端状态：未登录';
            }
        }

        function getAuthInputValues() {
            const email = document.getElementById('auth-email')?.value?.trim() || '';
            const password = document.getElementById('auth-password')?.value || '';
            return { email, password };
        }

        function clearPasswordInput() {
            const passwordInput = document.getElementById('auth-password');
            if (passwordInput) passwordInput.value = '';
        }

        async function registerWithEmailPassword() {
            if (!supabaseClient) {
                alert('Supabase 初始化失败，请刷新页面后重试。');
                return;
            }

            const { email, password } = getAuthInputValues();
            if (!email || !password) {
                alert('请先输入邮箱和密码。');
                return;
            }

            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password
            });

            if (error) {
                console.error('注册失败:', error);
                alert('注册失败：' + error.message);
                return;
            }

            if (data?.user) {
                alert('注册成功！如果你在 Supabase 开启了邮箱确认，请先去邮箱完成验证；如果没有开启，一般可以直接登录。');
            } else {
                alert('注册请求已提交，请检查邮箱确认信息。');
            }

            clearPasswordInput();
        }

        async function loginWithEmailPassword() {
            if (!supabaseClient) {
                alert('Supabase 初始化失败，请刷新页面后重试。');
                return;
            }

            const { email, password } = getAuthInputValues();
            if (!email || !password) {
                alert('请先输入邮箱和密码。');
                return;
            }

            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                console.error('登录失败:', error);
                alert('登录失败：' + error.message);
                return;
            }

            currentUser = data?.user || null;
            updateAuthStatusUI();
            clearPasswordInput();
            alert('登录成功！现在可以把本地存档上传到云端，或者从云端恢复。');
        }

        async function logoutSupabase() {
            if (!supabaseClient) {
                alert('Supabase 初始化失败，请刷新页面后重试。');
                return;
            }

            const { error } = await supabaseClient.auth.signOut();
            if (error) {
                console.error('退出登录失败:', error);
                alert('退出登录失败：' + error.message);
                return;
            }

            currentUser = null;
            updateAuthStatusUI();
            clearPasswordInput();
            alert('已退出登录。');
        }

        function getAllLocalSaves() {
            return JSON.parse(localStorage.getItem(SAVE_MANIFEST_KEY) || '{}');
        }

        function setAllLocalSaves(allSaves) {
            localStorage.setItem(SAVE_MANIFEST_KEY, JSON.stringify(allSaves || {}));
        }

        function clearAllLocalAutoSaveTimestamps() {
            const keysToRemove = [];

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(LAST_AUTO_SAVE_TIME_KEY_PREFIX)) {
                    keysToRemove.push(key);
                }
            }

            keysToRemove.forEach(key => localStorage.removeItem(key));
        }

        function sanitizePayloadForCloud(rawPayload) {
            const payload = JSON.parse(JSON.stringify(rawPayload || {}));

            if (payload.qrCodes) {
                delete payload.qrCodes;
            }

            return payload;
        }

        async function uploadAllLocalSavesToCloud() {
            if (!supabaseClient) {
                alert('Supabase 初始化失败，请刷新页面后重试。');
                return;
            }

            if (!currentUser) {
                alert('请先登录账号。');
                return;
            }

            if (typeof saveData === 'function') {
                saveData(true, false);
            }

            const allSaves = getAllLocalSaves();
            const slotNames = Object.keys(allSaves);

            if (slotNames.length === 0) {
                alert('本地没有可上传的存档。');
                return;
            }

            if (!confirm(`即将把本地的 ${slotNames.length} 个存档上传到云端，并覆盖云端同名存档，确定继续吗？`)) {
                return;
            }

            const rows = slotNames.map(slotName => ({
                user_id: currentUser.id,
                slot_name: slotName,
                payload: sanitizePayloadForCloud(allSaves[slotName])
            }));

            const { error } = await supabaseClient
                .from('user_saves')
                .upsert(rows, { onConflict: 'user_id,slot_name' });

            if (error) {
                console.error('上传云端失败:', error);
                alert('上传云端失败：' + error.message);
                return;
            }

            alert(`上传成功！已上传 ${rows.length} 个存档到云端。`);
        }

        async function downloadAllCloudSavesToLocal() {
            if (!supabaseClient) {
                alert('Supabase 初始化失败，请刷新页面后重试。');
                return;
            }

            if (!currentUser) {
                alert('请先登录账号。');
                return;
            }

            if (!confirm('从云端恢复会覆盖当前浏览器里的全部本地存档，确定继续吗？')) {
                return;
            }

            const { data, error } = await supabaseClient
                .from('user_saves')
                .select('slot_name, payload, updated_at')
                .order('updated_at', { ascending: false });

            if (error) {
                console.error('从云端获取数据失败:', error);
                alert('从云端获取数据失败：' + error.message);
                return;
            }

            if (!data || data.length === 0) {
                alert('云端没有找到任何存档。');
                return;
            }

            const allSaves = {};
            data.forEach(row => {
                allSaves[row.slot_name] = row.payload || {};
            });

            setAllLocalSaves(allSaves);
            clearAllLocalAutoSaveTimestamps();

            data.forEach(row => {
                const updatedAt = row.updated_at || new Date().toISOString();
                localStorage.setItem(LAST_AUTO_SAVE_TIME_KEY_PREFIX + row.slot_name, updatedAt);
            });

            const downloadedSlotNames = Object.keys(allSaves);
            let nextSlotName = currentSlotName;

            if (!allSaves[nextSlotName]) {
                if (allSaves[DEFAULT_SLOT_NAME]) nextSlotName = DEFAULT_SLOT_NAME;
                else nextSlotName = downloadedSlotNames[0];
            }

            currentSlotName = nextSlotName;
            localStorage.setItem(ACTIVE_SLOT_KEY, currentSlotName);

            if (typeof loadData === 'function') {
                loadData();
            }
            if (typeof updateLastAutoSaveTimeDisplay === 'function') {
                updateLastAutoSaveTimeDisplay();
            }

            alert(`恢复成功！已从云端拉取 ${data.length} 个存档到本地。当前存档已切换为【${currentSlotName}】。`);
        }