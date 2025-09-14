# 天翼云指定IP订购系统

这是一个基于Web的应用程序，用于通过天翼云的OpenAPI接口订购指定IP地址。

## 功能特点

- 支持填写天翼云的AccessKey和AccessSecretKey进行鉴权
- 支持选择不同的资源池（长沙42、郴州2、华南2、华东1）
- 支持选择不同的付费方式（按量付费、包月、包年）
- 支持选择不同的计费类型（按带宽计费、按流量计费）
- 支持设置带宽大小（1-300Mbps）
- 支持指定IP地址进行订购

## 系统要求

- Python 3.6+
- Flask
- 现代浏览器（Chrome、Firefox、Edge等）

## 安装与运行

1. 确保已安装Python 3.6或更高版本
2. 安装所需的Python包：

```bash
pip install flask requests
```

3. 运行服务器：

```bash
python server.py
```

4. 在浏览器中访问：http://localhost:5000

## 使用说明

1. 在页面中填写天翼云的AccessKey和AccessSecretKey
2. 从下拉菜单中选择资源池
3. 选择付费方式（按量付费、包月、包年）
4. 如果选择按量付费，可以选择计费类型（按带宽计费或按流量计费）
5. 使用滑动条或输入框设置带宽大小
6. 填写要订购的指定IP地址
7. 点击"提交订单"按钮

## 文件说明

- `index.html`: 网页界面
- `styles.css`: 样式表
- `script.js`: 前端JavaScript脚本
- `server.py`: 后端服务器（Python Flask）

## 注意事项

- 请确保填写的AccessKey和AccessSecretKey正确有效
- 请确保填写的IP地址格式正确（xxx.xxx.xxx.xxx）
- 请确保所选资源池中有可用的IP资源
- 如果遇到错误，请查看返回的错误信息

## 错误码参考

如果API调用失败，可以参考以下链接查看错误码说明：
- 服务状态码：https://eop.ctyun.cn/ebp/searchCtapi/ctapiStateCode?product=94
- 服务错误码：https://eop.ctyun.cn/ebp/searchCtapi/ctapiErrorCode?api=8526&product=94&service=%u865A%u62DF%u79C1%u6709%u4E91

## 安全提示

- 请勿在公共场合或不安全的环境中使用此应用
- 请妥善保管您的AccessKey和AccessSecretKey
- 建议在使用完毕后及时退出应用并清除浏览器缓存