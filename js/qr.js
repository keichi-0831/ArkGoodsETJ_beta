/* 肾码图片相关 */

        function handleQrCodeUpload(event) {
            const files = event.target.files;
            const previewContainer = document.getElementById('qr-image-preview-container');
            const placeholder = document.getElementById('qr-code-placeholder');
            const clearBtn = document.getElementById('clear-qr-codes-btn');

            if (!files || files.length === 0) return;

            const readPromises = [];
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (!file.type.startsWith('image/')) continue;

                const promise = new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = (e) => resolve(e.target.result);
                    reader.onerror = (e) => reject(e);
                    reader.readAsDataURL(file);
                });
                readPromises.push(promise);
            }

            Promise.all(readPromises).then(results => {
                results.forEach(src => {
                    const wrapper = document.createElement('div');
                    wrapper.className = 'qr-image-wrapper';

                    const img = document.createElement('img');
                    img.src = src;

                    const deleteBtn = document.createElement('button');
                    deleteBtn.className = 'qr-delete-button';
                    deleteBtn.textContent = '×';
                    deleteBtn.onclick = () => {
                        wrapper.remove();
                        saveQrCodes();
                        if (previewContainer.children.length === 0) {
                            placeholder.style.display = 'block';
                            clearBtn.style.display = 'none';
                        }
                    };

                    wrapper.appendChild(img);
                    wrapper.appendChild(deleteBtn);
                    previewContainer.appendChild(wrapper);
                });

                if (previewContainer.children.length > 0) {
                    placeholder.style.display = 'none';
                    clearBtn.style.display = 'inline-block';
                }

                saveQrCodes();
            }).catch(error => {
                console.error("Error reading files:", error);
                alert("读取图片文件时出错。");
            });

            event.target.value = '';
        }

        function clearQrCodes() {
            const previewContainer = document.getElementById('qr-image-preview-container');
            const placeholder = document.getElementById('qr-code-placeholder');
            const clearBtn = document.getElementById('clear-qr-codes-btn');

            if (confirm('确定要清空所有肾码图片吗？')) {
                previewContainer.innerHTML = '';
                placeholder.style.display = 'block';
                clearBtn.style.display = 'none';
                saveQrCodes();
            }
        }

        function saveQrCodes() {
            const qrImages = document.querySelectorAll('#qr-image-preview-container img');
            const qrCodes = [];
            qrImages.forEach(img => {
                if (img.src) {
                    qrCodes.push(img.src);
                }
            });
            localStorage.setItem(QR_CODES_KEY, JSON.stringify(qrCodes));
        }

        function loadQrCodes() {
            const savedQrCodes = localStorage.getItem(QR_CODES_KEY);
            if (!savedQrCodes) return;

            const qrCodes = JSON.parse(savedQrCodes);
            const previewContainer = document.getElementById('qr-image-preview-container');
            const placeholder = document.getElementById('qr-code-placeholder');
            const clearBtn = document.getElementById('clear-qr-codes-btn');

            previewContainer.innerHTML = '';

            qrCodes.forEach(src => {
                const wrapper = document.createElement('div');
                wrapper.className = 'qr-image-wrapper';

                const img = document.createElement('img');
                img.src = src;

                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'qr-delete-button';
                deleteBtn.textContent = '×';
                deleteBtn.onclick = () => {
                    wrapper.remove();
                    saveQrCodes();
                    if (previewContainer.children.length === 0) {
                        placeholder.style.display = 'block';
                        clearBtn.style.display = 'none';
                    }
                };

                wrapper.appendChild(img);
                wrapper.appendChild(deleteBtn);
                previewContainer.appendChild(wrapper);
            });

            if (previewContainer.children.length > 0) {
                placeholder.style.display = 'none';
                clearBtn.style.display = 'inline-block';
            }
        }
