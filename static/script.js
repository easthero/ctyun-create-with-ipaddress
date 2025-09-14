document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const accessKeyInput = document.getElementById('accessKey');
    const secretKeyInput = document.getElementById('secretKey');
    const regionSelect = document.getElementById('region');
    const paymentTypeRadios = document.querySelectorAll('input[name="paymentType"]');
    const cycleCountGroup = document.getElementById('cycleCountGroup');
    const cycleCountInput = document.getElementById('cycleCount');
    const cycleUnitSpan = document.getElementById('cycleUnit');
    const billingTypeGroup = document.getElementById('billingTypeGroup');
    const billingTypeRadios = document.querySelectorAll('input[name="billingType"]');
    const bandwidthSlider = document.getElementById('bandwidthSlider');
    const bandwidthValue = document.getElementById('bandwidthValue');
    const decreaseBandwidthBtn = document.getElementById('decreaseBandwidth');
    const increaseBandwidthBtn = document.getElementById('increaseBandwidth');
    const ipAddressInput = document.getElementById('ipAddress');
    const nameInput = document.getElementById('name');
    const submitBtn = document.getElementById('submitBtn');
    const resultContainer = document.getElementById('resultContainer');
    const resultContent = document.getElementById('resultContent');
    const loadingOverlay = document.getElementById('loadingOverlay');

    // 初始化事件监听
    initEventListeners();

    // 初始化事件监听函数
    function initEventListeners() {
        // 付费方式变更事件
        paymentTypeRadios.forEach(radio => {
            radio.addEventListener('change', handlePaymentTypeChange);
        });
        
        // 带宽滑动条事件
        bandwidthSlider.addEventListener('input', function() {
            bandwidthValue.value = this.value;
        });
        
        // 带宽输入框事件
        bandwidthValue.addEventListener('input', function() {
            let value = parseInt(this.value);
            if (isNaN(value)) value = 1;
            if (value < 1) value = 1;
            if (value > 300) value = 300;
            this.value = value;
            bandwidthSlider.value = value;
        });
        
        // 增减带宽按钮事件
        decreaseBandwidthBtn.addEventListener('click', function() {
            let value = parseInt(bandwidthValue.value);
            if (value > 1) {
                bandwidthValue.value = value - 1;
                bandwidthSlider.value = value - 1;
            }
        });
        
        increaseBandwidthBtn.addEventListener('click', function() {
            let value = parseInt(bandwidthValue.value);
            if (value < 300) {
                bandwidthValue.value = value + 1;
                bandwidthSlider.value = value + 1;
            }
        });
        
        // 提交按钮事件
        submitBtn.addEventListener('click', handleSubmit);
    }

    // 处理付费方式变更
    function handlePaymentTypeChange() {
        const paymentType = document.querySelector('input[name="paymentType"]:checked').value;
        
        // 处理订购时长显示
        if (paymentType === 'month' || paymentType === 'year') {
            cycleCountGroup.style.display = 'block';
            
            if (paymentType === 'month') {
                cycleCountInput.max = 11;
                cycleUnitSpan.textContent = '个月';
            } else {
                cycleCountInput.max = 3;
                cycleUnitSpan.textContent = '年';
            }
            
            // 包年包月隐藏计费类型选择
            billingTypeGroup.style.display = 'none';
            document.getElementById('billingType_bandwidth').checked = true;
        } else {
            // 按量付费显示计费类型选择（只显示按流量计费）
            cycleCountGroup.style.display = 'none';
            billingTypeGroup.style.display = 'block';
            document.getElementById('billingType_upflowc').checked = true;
        }
    }
    
    // 生成随机名称
    function generateRandomName() {
        const prefix = 'EIP';
        const timestamp = new Date().getTime().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `${prefix}-${timestamp}-${random}`;
    }

    // 验证IP地址格式
    function validateIPAddress(ipAddress) {
        const ipRegex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipRegex.test(ipAddress);
    }

    // 生成UUID
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    // 处理表单提交
    async function handleSubmit() {
        // 表单验证
        if (!validateForm()) return;
        
        // 显示加载动画
        loadingOverlay.style.display = 'flex';
        
        try {
            // 构建请求参数
            const params = buildRequestParams();
            
            // 调用API
            const result = await callCtyunAPI(params);
            
            // 显示结果
            displayResult(result);
        } catch (error) {
            displayError(error);
        } finally {
            // 隐藏加载动画
            loadingOverlay.style.display = 'none';
        }
    }

    // 表单验证
    function validateForm() {
        // 验证必填字段
        if (!accessKeyInput.value) {
            showToast('请输入AccessKey', 'error');
            accessKeyInput.focus();
            return false;
        }
        
        if (!secretKeyInput.value) {
            showToast('请输入AccessSecretKey', 'error');
            secretKeyInput.focus();
            return false;
        }
        
        if (!regionSelect.value) {
            showToast('请选择资源池', 'error');
            regionSelect.focus();
            return false;
        }
        
        const selectedPaymentType = document.querySelector('input[name="paymentType"]:checked');
        if (!selectedPaymentType) {
            showToast('请选择付费方式', 'error');
            return false;
        }
        
        // 验证IP地址格式
        const ipAddress = ipAddressInput.value.trim();
        if (!ipAddress) {
            showToast('请输入IP地址', 'error');
            ipAddressInput.focus();
            return false;
        }
        
        if (!validateIPAddress(ipAddress)) {
            showToast('请输入有效的IP地址，格式为：xxx.xxx.xxx.xxx', 'error');
            ipAddressInput.focus();
            return false;
        }
        
        return true;
    }
    
    // 显示提示信息
    function showToast(message, type = 'info') {
        // 如果页面中已存在toast，则移除
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }
        
        // 创建新的toast元素
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        // 添加到页面
        document.body.appendChild(toast);
        
        // 显示toast
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);
        
        // 3秒后隐藏
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }

    // 构建请求参数
    function buildRequestParams() {
        // 生成随机名称
        const randomName = generateRandomName();
        nameInput.value = randomName;
        
        const paymentType = document.querySelector('input[name="paymentType"]:checked').value;
        
        const params = {
            regionID: regionSelect.value,
            clientToken: generateUUID(),
            cycleType: paymentType,
            bandwidth: parseInt(bandwidthValue.value),
            name: randomName,
            ipAddress: ipAddressInput.value.trim()
        };
        
        // 如果是包年包月，添加订购时长
        if (paymentType === 'month' || paymentType === 'year') {
            params.cycleCount = parseInt(cycleCountInput.value);
        }
        
        // 如果是按量付费，添加计费类型
        if (paymentType === 'on_demand') {
            params.demandBillingType = document.querySelector('input[name="billingType"]:checked').value;
        }
        
        return params;
    }

    // 调用天翼云API
    async function callCtyunAPI(params) {
        // 构建API请求
        // 使用当前域名和端口，如果是本地开发环境，则使用localhost:5000
        const apiBaseUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
            ? 'http://localhost:5000' 
            : '';
        
        const apiUrl = `${apiBaseUrl}/api/create-with-ipaddress`;
        
        // 构建请求头
        const headers = {
            'Content-Type': 'application/json',
            'X-Access-Key': accessKeyInput.value,
            'X-Secret-Key': secretKeyInput.value
        };
        
        try {
            // 发送请求
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(params)
            });
            
            // 解析响应
            const result = await response.json();
            
            // 检查HTTP状态码
            if (result.status_code && result.status_code !== 200) {
                throw new Error(result.error || `请求失败，状态码: ${result.status_code}`);
            }
            
            // 兼容旧版本响应
            if (!response.ok && !result.status_code) {
                throw new Error(result.error || '请求失败');
            }
            
            // 检查API返回的statusCode
            if (result.status_code === 200 && result.data) {
                if (result.data.statusCode && result.data.statusCode !== 800) {
                    // API返回了非800的状态码，表示操作失败
                    const errorMsg = result.data.description || `API错误，状态码: ${result.data.statusCode}`;
                    throw new Error(errorMsg);
                }
            }
            
            // 检查后端处理的错误信息
            if (result.error) {
                throw new Error(result.error);
            }
            
            // 如果后端已经处理了成功标志，则使用它
            if (result.success === false) {
                throw new Error(result.error || '操作失败');
            }
            
            return result.data || result;
        } catch (error) {
            // 捕获网络错误或JSON解析错误
            throw new Error(error.message || '网络请求失败，请检查连接');
        }
    }

    // 显示结果
    function displayResult(result) {
        resultContent.textContent = JSON.stringify(result, null, 2);
        resultContainer.style.display = 'block';
        
        // 显示成功提示
        showToast('订单提交成功！', 'success');
        
        // 滚动到结果区域
        resultContainer.scrollIntoView({ behavior: 'smooth' });
    }

    // 显示错误
    function displayError(error) {
        resultContent.textContent = `错误: ${error.message}`;
        resultContainer.style.display = 'block';
        
        // 显示错误提示
        showToast(`提交失败: ${error.message}`, 'error');
        
        // 滚动到结果区域
        resultContainer.scrollIntoView({ behavior: 'smooth' });
    }
    
    // 页面加载时初始化
    // 默认选择按量付费
    document.getElementById('paymentType_on_demand').checked = true;
    handlePaymentTypeChange();
});