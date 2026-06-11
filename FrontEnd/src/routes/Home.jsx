import { useState, useEffect, useContext, useMemo } from 'react';
import { Form, Input, DatePicker, Select, Button, Space, Modal, Tag, message } from 'antd';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowTrendUp, faArrowTrendDown, faWallet, faPlus, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';

import ContentPanel from '../components/core/layout/ContentPanel';
import Table from '../components/core/table/Table';
import CostInput from '../components/core/controls/CostInput';
import CostValue from '../components/core/controls/CostValue';

import Api from '../helpers/core/Api';
import MessageContext from '../helpers/core/MessageContext';

const { Option } = Select;
const { RangePicker } = DatePicker;

const Home = () => {
  const { t } = useTranslation();
  useContext(MessageContext);

  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const [filters, setFilters] = useState({
    type: undefined,
    category: '',
    dateRange: []
  });

  const [form] = Form.useForm();

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = { limit: 0, sorter: '-date' };

      if (filters.type) params.type = filters.type;

      if (filters.category.trim()) params.category = filters.category.trim();

      if (filters.dateRange?.length === 2) {
        params.startDate = filters.dateRange[0].startOf('day').toISOString();
        params.endDate = filters.dateRange[1].endOf('day').toISOString();
      }

      const response = await Api.get('/transactions', { params });
      setTransactions(response.data);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || t('common.error');
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [filters.type, filters.category, filters.dateRange]);

  const totals = useMemo(
    () =>
      transactions.reduce(
        (acc, curr) => {
          if (curr.type === 'INCOME') acc.income += curr.amount;
          else acc.expense += curr.amount;
          return acc;
        },
        { income: 0, expense: 0 }
      ),
    [transactions]
  );

  const netBalance = totals.income - totals.expense;

  const openModal = (record = null) => {
    setEditingTransaction(record);
    if (record) {
      form.setFieldsValue({
        description: record.description,
        amount: record.amount,
        type: record.type,
        category: record.category,
        date: dayjs(record.date)
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ type: 'EXPENSE', date: dayjs() });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = { ...values, date: values.date.toISOString() };

      if (editingTransaction) {
        await Api.patch(`/transactions/${editingTransaction._id}`, payload);
      } else {
        await Api.post('/transactions', payload);
      }

      message.success(t('common.saved'));
      setIsModalOpen(false);
      fetchTransactions();
    } catch (err) {
      if (!err.errorFields) {
        const msg = err?.response?.data?.message || err?.message || t('common.error');
        message.error(msg);
      }
    }
  };

  const handleDelete = record =>
    Api.delete(`/transactions/${record._id}`).then(() => {
      fetchTransactions();
    });

  const handleResetFilters = () => {
    setFilters({
      type: undefined,
      category: '',
      dateRange: []
    });
  };

  const columns = [
    {
      title: t('common.description'),
      dataIndex: 'description',
      key: 'description'
    },
    {
      title: t('common.category'),
      dataIndex: 'category',
      key: 'category',
      render: category => (category ? <Tag color="blue">{category}</Tag> : '-')
    },
    {
      title: t('common.type'),
      dataIndex: 'type',
      key: 'type',
      render: type => {
        const isIncome = type === 'INCOME';
        return <Tag color={isIncome ? 'green' : 'red'}>{isIncome ? t('common.income') : t('common.expense')}</Tag>;
      }
    },
    {
      title: t('common.amount'),
      dataIndex: 'amount',
      key: 'amount',
      render: (amount, record) => (
        <span className="font-bold">
          <CostValue value={amount} className={record.type === 'INCOME' ? 'text-green-600' : 'text-red-600'} />
        </span>
      )
    },
    {
      title: t('common.date'),
      dataIndex: 'date',
      key: 'date',
      render: date => dayjs(date).format('DD/MM/YYYY')
    }
  ];

  return (
    <ContentPanel title={t('common.transactions')} loading={loading} className="bg-slate-50 dark:bg-slate-950">
      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex transform items-center justify-between rounded-xl bg-emerald-500 p-5 text-white shadow-lg transition-transform duration-300 hover:scale-[1.02]">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider opacity-90">{t('common.totalIncome')}</span>
            <h2 className="mt-1 text-3xl font-extrabold">
              <CostValue value={totals.income} />
            </h2>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
            <FontAwesomeIcon icon={faArrowTrendUp} />
          </div>
        </div>

        <div className="flex transform items-center justify-between rounded-xl bg-rose-500 p-5 text-white shadow-lg transition-transform duration-300 hover:scale-[1.02]">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider opacity-90">
              {t('common.totalExpense')}
            </span>
            <h2 className="mt-1 text-3xl font-extrabold">
              <CostValue value={totals.expense} />
            </h2>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
            <FontAwesomeIcon icon={faArrowTrendDown} />
          </div>
        </div>

        <div
          className={`flex transform items-center justify-between rounded-xl p-5 text-white shadow-lg transition-transform duration-300 hover:scale-[1.02] ${netBalance >= 0 ? 'bg-blue-500' : 'bg-amber-500'}`}
        >
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider opacity-90">{t('common.netBalance')}</span>
            <h2 className="mt-1 text-3xl font-extrabold">
              <CostValue value={netBalance} />
            </h2>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
            <FontAwesomeIcon icon={faWallet} />
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <Space wrap size="middle">
          <Select
            placeholder={t('common.type')}
            allowClear
            style={{ width: 150 }}
            value={filters.type}
            onChange={val => setFilters(prev => ({ ...prev, type: val }))}
          >
            <Option value="INCOME">{t('common.income')}</Option>
            <Option value="EXPENSE">{t('common.expense')}</Option>
          </Select>

          <Input
            placeholder={t('common.category')}
            allowClear
            style={{ width: 180 }}
            value={filters.category}
            onChange={e => setFilters(prev => ({ ...prev, category: e.target.value }))}
          />

          <RangePicker
            value={filters.dateRange}
            onChange={val => setFilters(prev => ({ ...prev, dateRange: val }))}
            format="DD/MM/YYYY"
          />
        </Space>

        <Space>
          <Button onClick={handleResetFilters} icon={<FontAwesomeIcon icon={faRotateRight} />}>
            Reset
          </Button>
          <Button type="primary" icon={<FontAwesomeIcon icon={faPlus} />} onClick={() => openModal()}>
            {t('common.add')}
          </Button>
        </Space>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <Table
          dataSource={transactions}
          columns={columns}
          rowKey="_id"
          loading={loading}
          deleteSaveButtonOnRow
          editCancelButtonOnRow
          onDelete={handleDelete}
          onEdit={openModal}
          totalCount={transactions.length}
        />
      </div>

      <Modal
        title={editingTransaction ? t('common.editTransaction') : t('common.addTransaction')}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="type"
            label={t('common.type')}
            rules={[{ required: true, message: t('validation.required') }]}
          >
            <Select>
              <Option value="INCOME">{t('common.income')}</Option>
              <Option value="EXPENSE">{t('common.expense')}</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="amount"
            label={t('common.amount')}
            rules={[
              { required: true, message: t('validation.required') },
              {
                validator: (_, val) =>
                  val && parseFloat(val) < 0.01
                    ? Promise.reject(new Error(t('validation.minAmount') || "L'importo deve essere maggiore di 0"))
                    : Promise.resolve()
              }
            ]}
          >
            <CostInput style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="description"
            label={t('common.description')}
            rules={[
              { required: true, message: t('validation.required') },
              { max: 255, message: t('validation.maxLength') || 'Massimo 255 caratteri' }
            ]}
          >
            <Input placeholder={t('placeholder.description') || 'Es: Spesa supermercato'} />
          </Form.Item>

          <Form.Item
            name="category"
            label={t('common.category')}
            rules={[
              { required: true, message: t('validation.required') },
              { max: 100, message: t('validation.maxLength') || 'Massimo 100 caratteri' }
            ]}
          >
            <Input placeholder={t('placeholder.category') || 'Es: Cibo, Bollette...'} />
          </Form.Item>

          <Form.Item
            name="date"
            label={t('common.date')}
            rules={[{ required: true, message: t('validation.required') }]}
          >
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
        </Form>
      </Modal>
    </ContentPanel>
  );
};

export default Home;
