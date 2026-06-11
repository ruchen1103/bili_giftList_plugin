import './App.css';
import 'antd/dist/antd.min.css';
import { Alert, Button, DatePicker, message, Select, Space, Table, Typography } from 'antd';
import React from 'react';
import axios from 'axios';
import ExportJsonExcel from 'js-export-excel';
import moment from 'moment';
import 'moment/locale/zh-cn';

moment.locale('zh-cn');

const { RangePicker } = DatePicker;
const { Option } = Select;
const { Text, Title } = Typography;

const today = moment().format('YYYY-MM-DD');
const defaultStartDay = moment().subtract(1, 'months').format('YYYY-MM-DD');
const api = axios.create({
	baseURL: 'https://api.live.bilibili.com',
	withCredentials: true,
	timeout: 15000
});

class App extends React.Component {
	constructor(props) {
		super(props);
		this.state = {
			giftID: '',
			startTime: defaultStartDay,
			endTime: today,
			giftTypeList: [],
			giftList: [],
			loading: false,
			exportData: []
		};
	}

	componentDidMount() {
		this.getGiftTypeList();
	}

	toExportRows = (list) =>
		list.map((item) => ({
			UID: item.uid,
			昵称: item.uname,
			礼物类型: item.gift_name,
			赠送数量: item.gift_num,
			礼物价值: item.normal_gold,
			赠送时间: item.time
		}));

	getGiftList = async (time) => {
		const response = await api.get('/xlive/revenue/v1/giftStream/getReceivedGiftStreamNextList', {
			params: {
				limit: 20,
				coin_type: '',
				gift_id: this.state.giftID,
				begin_time: time,
				uname: ''
			}
		});

		if (response.data.code !== 0) {
			throw new Error(response.data.message || '查询礼物流水失败');
		}

		return response.data.data?.list || [];
	};

	getGiftTypeList = async () => {
		try {
			const response = await api.get('/gift/v1/master/getGiftTypes');
			if (response.data.message === 'success') {
				this.setState({ giftTypeList: response.data.data || [] });
				message.success('已读取 B 站登录信息');
			} else {
				message.warning(response.data.message || '读取礼物类型失败，请确认已登录 B 站');
			}
		} catch (error) {
			message.warning(`读取礼物类型失败：${error.message}`);
		}
	};

	timeOnChange = (dates, dateStrings) => {
		this.setState({ startTime: dateStrings[0], endTime: dateStrings[1] });
	};

	setGiftTypeId = (id) => {
		this.setState({ giftID: id });
	};

	getAllGiftList = async () => {
		const { startTime, endTime } = this.state;
		if (!startTime || !endTime) {
			message.warning('请先选择查询时间');
			return;
		}

		const start = moment(startTime, 'YYYY-MM-DD');
		const end = moment(endTime, 'YYYY-MM-DD');
		if (end.diff(start, 'days') > 60) {
			message.warning('单次最多查询 60 天，避免触发接口限流');
			return;
		}

		this.setState({ giftList: [], exportData: [], loading: true });
		try {
			const giftList = [];
			for (let day = start.clone(); day.isSameOrBefore(end, 'day'); day.add(1, 'day')) {
				const dayList = await this.getGiftList(day.format('YYYY-MM-DD'));
				giftList.push(...dayList);
			}

			this.setState({
				giftList,
				exportData: this.toExportRows(giftList),
				loading: false
			});
			message.success(`查询完成，共 ${giftList.length} 条记录`);
		} catch (error) {
			message.warning(error.message);
			this.setState({ loading: false });
		}
	};

	ExportToExcel = () => {
		const { startTime, endTime, exportData } = this.state;
		if (!exportData.length) {
			message.warning('暂无可导出的数据');
			return;
		}

		const option = {
			fileName: `礼物流水表 ${startTime} 至 ${endTime}`,
			datas: [
				{
					sheetData: exportData,
					sheetFilter: ['UID', '昵称', '礼物类型', '赠送数量', '礼物价值', '赠送时间'],
					sheetHeader: ['UID', '昵称', '礼物类型', '赠送数量', '礼物价值', '赠送时间']
				}
			]
		};

		new ExportJsonExcel(option).saveExcel();
	};

	render() {
		const { giftTypeList, giftList, loading } = this.state;
		const columns = [
			{ title: 'UID', dataIndex: 'uid', key: 'uid', width: 120 },
			{ title: '昵称', dataIndex: 'uname', key: 'uname', width: 140 },
			{ title: '礼物类型', dataIndex: 'gift_name', key: 'gift_name', width: 120 },
			{ title: '赠送数量', dataIndex: 'gift_num', key: 'gift_num', width: 100 },
			{ title: '礼物价值', dataIndex: 'normal_gold', key: 'normal_gold', width: 100 },
			{ title: '赠送时间', dataIndex: 'time', key: 'time', width: 170 }
		];

		return (
			<div className="App">
				<header className="toolbar">
					<div>
						<Title level={4} className="title">
							B 站礼物流水查询
						</Title>
						<Text type="secondary">使用前请先在当前 Chrome 浏览器登录 bilibili.com。</Text>
					</div>
					<Space wrap>
						<Select className="gift-select" onSelect={this.setGiftTypeId} defaultValue="">
							<Option value="">全部礼物</Option>
							{giftTypeList.map((item) => (
								<Option value={item.gift_id} key={item.gift_id}>
									{item.gift_name}
								</Option>
							))}
						</Select>
						<RangePicker
							defaultValue={[moment(defaultStartDay, 'YYYY-MM-DD'), moment(today, 'YYYY-MM-DD')]}
							format="YYYY-MM-DD"
							onChange={this.timeOnChange}
							allowClear={false}
						/>
						<Button type="primary" loading={loading} onClick={this.getAllGiftList}>
							查询
						</Button>
						<Button onClick={this.ExportToExcel}>导出</Button>
					</Space>
				</header>
				<Alert
					className="login-tip"
					type="info"
					showIcon
					message="扩展会直接请求 B 站直播接口，并自动携带当前浏览器里的 B 站登录 Cookie。"
				/>
				<Table
					rowKey={(record, index) => `${record.uid}-${record.time}-${index}`}
					dataSource={giftList}
					columns={columns}
					loading={loading}
					size="small"
					scroll={{ x: 750, y: 430 }}
					pagination={{ showQuickJumper: true, pageSize: 20 }}
				/>
			</div>
		);
	}
}

export default App;
