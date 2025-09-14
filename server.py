# -*- coding: utf8 -*-

from flask import Flask, request, jsonify, send_from_directory, render_template
import urllib
import datetime
import requests
import json
import hashlib
import base64
import hmac
import uuid
import os
import sys

app = Flask(__name__, static_url_path='/static', static_folder='static')

# 跨域支持
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,X-Access-Key,X-Secret-Key')
    response.headers.add('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    return response

# 静态文件服务
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

# API接口
@app.route('/api/create-with-ipaddress', methods=['POST', 'OPTIONS'])
def create_with_ipaddress():
    if request.method == 'OPTIONS':
        return jsonify({})
    
    # 获取请求数据
    data = request.json
    access_key = request.headers.get('X-Access-Key')
    secret_key = request.headers.get('X-Secret-Key')
    
    # 验证必要参数
    if not access_key or not secret_key:
        return jsonify({'error': '缺少认证信息'}), 400
    
    if not data:
        return jsonify({'error': '缺少请求参数'}), 400
    
    try:
        # 调用天翼云API
        result = call_ctyun_api(access_key, secret_key, data)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def hmac_sha256(secret, data):
    if isinstance(secret, bytes):
        secret = bytearray(secret)
    else:
        secret = bytearray(secret, 'utf8')
    data = bytearray(data, 'utf8')
    return hmac.new(secret, data, digestmod=hashlib.sha256).digest()

def base64_of_hmac(data):
    return base64.b64encode(data)

def get_request_uuid():
    return str(uuid.uuid1())

def get_sorted_str(data):
    """
    鉴权用的参数整理
    :param data: dict 需要整理的参数
    :return: str
    """
    sorted_data = sorted(data.items(), key=lambda item: item[0])
    str_list = map(lambda x_y: '%s=%s' % (x_y[0], x_y[1]), sorted_data)
    return '&'.join(str_list)

def build_sign(query_params, body_params, eop_date, request_uuid, method, secret_key, access_key):
    """
    计算鉴权字段
    :param query_params: dict get请求中的参数
    :param body_params: dict post请求中的参数
    :param eop_date: str 请求时间，格式为：'%Y%m%dT%H%M%SZ'
    :return: str
    """
    body_str = ""
    body_str = json.dumps(body_params) if body_params else ''
    
    if method == 'POST':
        if isinstance(body_params, dict):
            body_digest = hashlib.sha256(json.dumps(body_params).encode('utf-8')).hexdigest()
        else:
            body_digest = hashlib.sha256(body_params.encode('utf-8')).hexdigest()
    else:
        body_digest = hashlib.sha256(body_str.encode('utf-8')).hexdigest()
    
    # 请求头中必要的两个参数
    header_str = 'ctyun-eop-request-id:%s\neop-date:%s\n' % (request_uuid, eop_date)
    # url中的参数，或get参数
    query_str = encode_query_str(get_sorted_str(query_params))
    signature_str = '%s\n%s\n%s' % (header_str, query_str, body_digest)
    
    sign_date = eop_date.split('T')[0]

    # 计算鉴权密钥
    k_time = hmac_sha256(secret_key, eop_date)
    k_ak = hmac_sha256(k_time, access_key)
    k_date = hmac_sha256(k_ak, sign_date)

    signature_base64 = base64_of_hmac(hmac_sha256(k_date, signature_str))
    # 构建请求头的鉴权字段值
    sign_header = '%s Headers=ctyun-eop-request-id;eop-date Signature=%s' % (access_key, signature_base64.decode('utf8'))
    
    return sign_header

def encode_query_str(query):
    after_query = ""
    if len(query) != 0:
        param = query.split("&")
        param.sort()
        for s in param:
            if len(after_query) < 1:
                s_parts = s.split("=")
                if len(s_parts) <= 2:
                    encode_str = urllib.parse.quote(s_parts[1]) if len(s_parts) > 1 else ""
                    s = s_parts[0] + "=" + encode_str
                    after_query = after_query + s
                else:
                    encode_str = ""
                    s = s_parts[0] + "=" + encode_str
                    after_query = after_query + s
            else:
                s_parts = s.split("=")
                if len(s_parts) >= 2:
                    encode_str = urllib.parse.quote(s_parts[1])
                    s = s_parts[0] + "=" + encode_str
                    after_query = after_query + "&" + s
                else:
                    encode_str = ""
                    s = s_parts[0] + "=" + encode_str
                    after_query = after_query + "&" + s

    return after_query

def call_ctyun_api(access_key, secret_key, params):
    """
    调用天翼云API
    :param access_key: 访问密钥
    :param secret_key: 安全密钥
    :param params: 请求参数
    :return: API响应
    """
    # API地址
    url = "https://ctvpc-global.ctapi.ctyun.cn/v4/eip/create-with-ipaddress"
    
    # 构建请求头
    now = datetime.datetime.now()
    eop_date = datetime.datetime.strftime(now, '%Y%m%dT%H%M%SZ')
    request_uuid = get_request_uuid()
    
    # 构建签名
    query_params = {}
    body_params = params
    
    # 构建请求头
    headers = {
        'Content-type': 'application/json;charset=UTF-8',
        'ctyun-eop-request-id': request_uuid,
        'Eop-Authorization': build_sign(query_params, body_params, eop_date, request_uuid, 'POST', secret_key, access_key),
        'Eop-date': eop_date,
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/110.0'
    }
    
    # 发送请求
    response = requests.post(url, json=params, headers=headers, verify=False)
    
    # 返回结果
    status_code = response.status_code
    print("=== 天翼云API原始响应 ===")
    print(f"状态码: {status_code}")
    print("响应头:")
    for header, value in response.headers.items():
        print(f"  {header}: {value}")
    print("响应内容:")
    print(response.text)
    print("======================")
    
    result = {
        'status_code': status_code,
        'data': None,
        'error': None,
        'success': False
    }
    
    if status_code == 200:
        # HTTP状态码为200时，解析响应内容中的statusCode
        try:
            response_data = response.json()
            result['data'] = response_data

            # 检查响应中的statusCode
            if 'statusCode' in response_data:
                if response_data['statusCode'] == 800:
                    # 创建成功
                    result['success'] = True
                else:
                    print("操作失败")
                    # 其他statusCode表示错误
                    error_msg = '操作失败'
                    if 'description' in response_data:
                        error_msg = response_data['description']
                    result['error'] = f'API错误: {error_msg} (状态码: {response_data["statusCode"]})'
            else:
                # 响应中没有statusCode字段
                result['error'] = '无效的API响应格式: 缺少statusCode字段'
        except Exception as e:
            result['error'] = f'解析响应失败: {str(e)}'
    else:
        # HTTP状态码不是200的情况
        if status_code == 400:
            result['error'] = '请求错误: 请检查您的请求参数是否正确'
        elif status_code == 401:
            result['error'] = '无权限: 请检查您的AccessKey和SecretKey是否正确'
        elif status_code == 403:
            result['error'] = '访问受限: 您的账号没有权限执行此操作'
        elif status_code == 404:
            result['error'] = '请求路径不存在: 请检查API地址是否正确'
        elif status_code == 429:
            result['error'] = '请求次数过多: 请稍后再试'
        elif status_code == 500:
            result['error'] = '服务器异常: 请稍后再试或联系管理员'
        elif status_code == 502:
            result['error'] = '网关错误: 请稍后再试'
        elif status_code == 503:
            result['error'] = '服务不可用: 系统维护中，请稍后再试'
        else:
            result['error'] = f'未知错误: 状态码 {status_code}'
    
    return result

if __name__ == '__main__':
    # 禁用SSL警告
    import urllib3
    urllib3.disable_warnings()
    
    # 启动服务器
    app.run(host='0.0.0.0', port=5000, debug=True)
