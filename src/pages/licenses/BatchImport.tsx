import React, { useState, useCallback } from 'react';
import {
  Upload, FileText, CheckCircle, XCircle, AlertTriangle,
  Download, Trash2, Plus
} from 'lucide-react';
import { Modal } from '@/components/Modal/Modal';
import { useLicenseStore } from '@/store/useLicenseStore';
import { useToast } from '@/store/useToastStore';
import type { ImportLicense, ImportResult, LicenseType } from '@/services/types';
import { LicenseTypeLabels } from '@/services/types';
import { cn } from '@/lib/utils';

interface BatchImportProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PreviewRow extends ImportLicense {
  _errors?: string[];
  _valid: boolean;
}

const BatchImport: React.FC<BatchImportProps> = ({ isOpen, onClose }) => {
  const { batchImport, loading } = useLicenseStore();
  const { showToast } = useToast();

  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload');
  const [previewData, setPreviewData] = useState<PreviewRow[]>([]);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const sampleTemplate: ImportLicense[] = [
    {
      productName: 'Adobe Photoshop',
      version: '2024',
      vendor: 'Adobe',
      purchaseQuantity: 50,
      purchaseDate: '2024-01-15',
      expiryDate: '2025-01-15',
      licenseType: 'per_seat',
      cost: 150000,
      purchaseOrder: 'PO-2024-001',
      description: '设计团队使用',
    },
    {
      productName: 'Microsoft Office 365',
      version: '2024',
      vendor: 'Microsoft',
      purchaseQuantity: 200,
      purchaseDate: '2024-02-01',
      expiryDate: '2025-02-01',
      licenseType: 'per_seat',
      cost: 240000,
      purchaseOrder: 'PO-2024-002',
      description: '全员授权',
    },
  ];

  const downloadTemplate = () => {
    const headers = [
      '产品名称', '版本号', '供应商', '购买数量', '采购日期',
      '到期日期', '授权方式', '采购金额', '采购订单号', '备注说明'
    ];
    const keyMap: Record<string, keyof ImportLicense> = {
      '产品名称': 'productName',
      '版本号': 'version',
      '供应商': 'vendor',
      '购买数量': 'purchaseQuantity',
      '采购日期': 'purchaseDate',
      '到期日期': 'expiryDate',
      '授权方式': 'licenseType',
      '采购金额': 'cost',
      '采购订单号': 'purchaseOrder',
      '备注说明': 'description',
    };

    const rows = sampleTemplate.map(item =>
      headers.map(h => {
        const key = keyMap[h];
        const value = item[key];
        if (key === 'licenseType' && typeof value === 'string') {
          return LicenseTypeLabels[value as LicenseType] || value;
        }
        return String(value ?? '');
      }).join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '许可证导入模板.csv';
    link.click();
  };

  const validateRow = (row: any, index: number): PreviewRow => {
    const errors: string[] = [];

    const licenseTypeMap: Record<string, LicenseType> = {
      '按座位': 'per_seat',
      '按设备': 'per_device',
      '企业授权': 'enterprise',
      'per_seat': 'per_seat',
      'per_device': 'per_device',
      'enterprise': 'enterprise',
    };

    if (!row.productName || String(row.productName).trim() === '') {
      errors.push(`第${index + 1}行：产品名称不能为空`);
    }
    if (!row.version || String(row.version).trim() === '') {
      errors.push(`第${index + 1}行：版本号不能为空`);
    }
    if (!row.vendor || String(row.vendor).trim() === '') {
      errors.push(`第${index + 1}行：供应商不能为空`);
    }
    if (!row.purchaseQuantity || isNaN(Number(row.purchaseQuantity)) || Number(row.purchaseQuantity) < 1) {
      errors.push(`第${index + 1}行：购买数量必须为大于0的数字`);
    }
    if (!row.purchaseDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.purchaseDate))) {
      errors.push(`第${index + 1}行：采购日期格式不正确，应为 YYYY-MM-DD`);
    }
    if (!row.expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.expiryDate))) {
      errors.push(`第${index + 1}行：到期日期格式不正确，应为 YYYY-MM-DD`);
    }
    if (row.purchaseDate && row.expiryDate && new Date(row.expiryDate) <= new Date(row.purchaseDate)) {
      errors.push(`第${index + 1}行：到期日期必须晚于采购日期`);
    }
    if (!row.licenseType || !licenseTypeMap[String(row.licenseType)]) {
      errors.push(`第${index + 1}行：授权方式必须是"按座位"、"按设备"或"企业授权"`);
    }
    if (row.cost === undefined || row.cost === null || isNaN(Number(row.cost)) || Number(row.cost) < 0) {
      errors.push(`第${index + 1}行：采购金额必须为大于等于0的数字`);
    }
    if (!row.purchaseOrder || String(row.purchaseOrder).trim() === '') {
      errors.push(`第${index + 1}行：采购订单号不能为空`);
    }

    const validRow: PreviewRow = {
      productName: String(row.productName || '').trim(),
      version: String(row.version || '').trim(),
      vendor: String(row.vendor || '').trim(),
      purchaseQuantity: Number(row.purchaseQuantity) || 0,
      purchaseDate: String(row.purchaseDate || ''),
      expiryDate: String(row.expiryDate || ''),
      licenseType: licenseTypeMap[String(row.licenseType)] || 'per_seat',
      cost: Number(row.cost) || 0,
      purchaseOrder: String(row.purchaseOrder || '').trim(),
      description: row.description ? String(row.description).trim() : undefined,
      _errors: errors,
      _valid: errors.length === 0,
    };

    return validRow;
  };

  const parseCSV = (content: string): PreviewRow[] => {
    const lines = content.split('\n').filter(line => line.trim() !== '');
    if (lines.length < 2) {
      showToast({ type: 'error', title: 'CSV文件格式不正确，至少需要表头和一行数据' });
      return [];
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const keyMap: Record<string, string> = {
      '产品名称': 'productName',
      '版本号': 'version',
      '供应商': 'vendor',
      '购买数量': 'purchaseQuantity',
      '采购日期': 'purchaseDate',
      '到期日期': 'expiryDate',
      '授权方式': 'licenseType',
      '采购金额': 'cost',
      '采购订单号': 'purchaseOrder',
      '备注说明': 'description',
    };

    const dataRows = lines.slice(1);
    return dataRows.map((line, index) => {
      const values = line.split(',');
      const row: any = {};
      headers.forEach((header, i) => {
        const key = keyMap[header] || header;
        row[key] = values[i]?.trim() || '';
      });
      return validateRow(row, index);
    });
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }, []);

  const processFile = (file: File) => {
    if (!file.name.endsWith('.csv')) {
      showToast({ type: 'error', title: '请上传CSV格式的文件' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const data = parseCSV(content);
      setPreviewData(data);
      setStep('preview');
    };
    reader.onerror = () => {
      showToast({ type: 'error', title: '文件读取失败' });
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const addEmptyRow = () => {
    const newRow: PreviewRow = {
      productName: '',
      version: '',
      vendor: '',
      purchaseQuantity: 1,
      purchaseDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      licenseType: 'per_seat',
      cost: 0,
      purchaseOrder: '',
      description: '',
      _errors: [],
      _valid: false,
    };
    setPreviewData([...previewData, newRow]);
  };

  const updateRow = (index: number, field: keyof PreviewRow, value: any) => {
    const updated = [...previewData];
    const row = { ...updated[index], [field]: value };
    updated[index] = validateRow(row, index);
    setPreviewData(updated);
  };

  const removeRow = (index: number) => {
    setPreviewData(previewData.filter((_, i) => i !== index));
  };

  const handleImport = async () => {
    const validData = previewData.filter(row => row._valid);
    if (validData.length === 0) {
      showToast({ type: 'error', title: '没有有效的数据可以导入' });
      return;
    }

    try {
      const result = await batchImport(validData);
      setImportResult(result);
      setStep('result');
      if (result.success > 0) {
        showToast({ type: 'success', title: `成功导入 ${result.success} 条许可证` });
      }
      if (result.failed > 0) {
        showToast({ type: 'warning', title: `${result.failed} 条导入失败` });
      }
    } catch (error) {
      showToast({ type: 'error', title: error instanceof Error ? error.message : '导入失败' });
    }
  };

  const handleClose = () => {
    setStep('upload');
    setPreviewData([]);
    setImportResult(null);
    onClose();
  };

  const validCount = previewData.filter(r => r._valid).length;
  const invalidCount = previewData.filter(r => !r._valid).length;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="批量导入许可证"
      size="xl"
      footer={
        step === 'upload' ? (
          <>
            <button
              onClick={handleClose}
              className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button
              onClick={downloadTemplate}
              className="px-4 py-2.5 text-sm font-medium text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              下载模板
            </button>
          </>
        ) : step === 'preview' ? (
          <>
            <button
              onClick={() => { setStep('upload'); setPreviewData([]); }}
              className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              返回上传
            </button>
            <button
              onClick={addEmptyRow}
              className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              添加行
            </button>
            <button
              onClick={handleImport}
              disabled={loading || validCount === 0}
              className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              导入 ({validCount} 条)
            </button>
          </>
        ) : (
          <button
            onClick={handleClose}
            className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
          >
            完成
          </button>
        )
      }
    >
      {step === 'upload' && (
        <div className="space-y-6">
          <div
            className={cn(
              'border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer',
              dragActive
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept=".csv"
              onChange={handleFileInput}
              className="hidden"
            />
            <div className="w-16 h-16 mx-auto bg-primary-50 rounded-full flex items-center justify-center mb-4">
              <Upload className="w-8 h-8 text-primary-600" />
            </div>
            <p className="text-lg font-medium text-gray-900 mb-2">拖拽CSV文件到此处</p>
            <p className="text-sm text-gray-500 mb-4">或点击选择文件</p>
            <p className="text-xs text-gray-400">仅支持CSV格式，最大10MB</p>
          </div>

          <div className="p-4 bg-gray-50 rounded-lg">
            <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              导入说明
            </h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
                <span>请先下载模板，按照模板格式填写许可证信息</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
                <span>授权方式请填写：按座位、按设备 或 企业授权</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
                <span>日期格式请使用 YYYY-MM-DD，例如：2024-01-15</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-warning-500 mt-0.5 flex-shrink-0" />
                <span>导入前请仔细核对数据，导入后无法撤销</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                共 {previewData.length} 条数据
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-success-50 text-success-600 rounded-full">
                <CheckCircle className="w-3 h-3" />
                {validCount} 条有效
              </span>
              {invalidCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-danger-50 text-danger-600 rounded-full">
                  <XCircle className="w-3 h-3" />
                  {invalidCount} 条错误
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto border border-gray-100 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">产品名称</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">版本</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">供应商</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-600">数量</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-600">到期日期</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">授权方式</th>
                  <th className="px-3 py-2 text-right font-medium text-gray-600">金额</th>
                  <th className="px-3 py-2 text-center font-medium text-gray-600">状态</th>
                  <th className="px-3 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {previewData.map((row, index) => (
                  <tr key={index} className={cn(!row._valid && 'bg-danger-50/50')}>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.productName}
                        onChange={(e) => updateRow(index, 'productName', e.target.value)}
                        className={cn(
                          'w-full px-2 py-1 border rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500',
                          !row._valid && row.productName === '' ? 'border-danger-500' : 'border-gray-200'
                        )}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.version}
                        onChange={(e) => updateRow(index, 'version', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.vendor}
                        onChange={(e) => updateRow(index, 'vendor', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="1"
                        value={row.purchaseQuantity}
                        onChange={(e) => updateRow(index, 'purchaseQuantity', parseInt(e.target.value) || 0)}
                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="date"
                        value={row.expiryDate}
                        onChange={(e) => updateRow(index, 'expiryDate', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.licenseType}
                        onChange={(e) => updateRow(index, 'licenseType', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
                      >
                        {Object.entries(LicenseTypeLabels).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        value={row.cost}
                        onChange={(e) => updateRow(index, 'cost', parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                    </td>
                    <td className="px-3 py-2 text-center">
                      {row._valid ? (
                        <CheckCircle className="w-5 h-5 text-success-500 mx-auto" />
                      ) : (
                        <div className="group relative">
                          <XCircle className="w-5 h-5 text-danger-500 mx-auto" />
                          {row._errors && row._errors.length > 0 && (
                            <div className="absolute z-10 bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                              {row._errors.join('\n')}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => removeRow(index)}
                        className="p-1 text-gray-400 hover:text-danger-500 hover:bg-danger-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {previewData.some(r => r._errors && r._errors.length > 0) && (
            <div className="p-4 bg-danger-50 rounded-lg">
              <h4 className="text-sm font-medium text-danger-900 mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                错误提示
              </h4>
              <ul className="text-xs text-danger-700 space-y-1">
                {previewData.flatMap((row, i) =>
                  row._errors?.map((err, j) => (
                    <li key={`${i}-${j}`}>• {err}</li>
                  )) || []
                )}
              </ul>
            </div>
          )}
        </div>
      )}

      {step === 'result' && importResult && (
        <div className="space-y-6">
          <div className="text-center py-8">
            {importResult.success > 0 && importResult.failed === 0 ? (
              <>
                <div className="w-20 h-20 mx-auto bg-success-50 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle className="w-10 h-10 text-success-500" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">导入成功</h2>
                <p className="text-gray-600">成功导入 {importResult.success} 条许可证</p>
              </>
            ) : importResult.failed > 0 && importResult.success === 0 ? (
              <>
                <div className="w-20 h-20 mx-auto bg-danger-50 rounded-full flex items-center justify-center mb-4">
                  <XCircle className="w-10 h-10 text-danger-500" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">导入失败</h2>
                <p className="text-gray-600">所有 {importResult.failed} 条数据导入失败</p>
              </>
            ) : (
              <>
                <div className="w-20 h-20 mx-auto bg-warning-50 rounded-full flex items-center justify-center mb-4">
                  <AlertTriangle className="w-10 h-10 text-warning-500" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">部分导入成功</h2>
                <p className="text-gray-600">
                  成功 {importResult.success} 条，失败 {importResult.failed} 条
                </p>
              </>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-gray-900">{previewData.length}</p>
              <p className="text-xs text-gray-500">总数据量</p>
            </div>
            <div className="p-4 bg-success-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-success-600">{importResult.success}</p>
              <p className="text-xs text-gray-500">成功导入</p>
            </div>
            <div className="p-4 bg-danger-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-danger-600">{importResult.failed}</p>
              <p className="text-xs text-gray-500">导入失败</p>
            </div>
          </div>

          {importResult.errors.length > 0 && (
            <div className="p-4 bg-danger-50 rounded-lg">
              <h4 className="text-sm font-medium text-danger-900 mb-2">错误详情</h4>
              <ul className="text-xs text-danger-700 space-y-1 max-h-40 overflow-y-auto">
                {importResult.errors.map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-4 bg-primary-50 rounded-lg">
            <h4 className="text-sm font-medium text-primary-900 mb-2">导入摘要</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">新增许可证</span>
                <span className="font-medium text-gray-900">{importResult.success} 款</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">新增授权数</span>
                <span className="font-medium text-gray-900">
                  {previewData.filter(r => r._valid).reduce((sum, r) => sum + r.purchaseQuantity, 0)} 个
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">新增采购金额</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(previewData.filter(r => r._valid).reduce((sum, r) => sum + r.cost, 0))}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default BatchImport;
