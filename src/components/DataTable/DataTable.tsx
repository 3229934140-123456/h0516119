import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
  Search,
  Filter,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { EmptyState } from '../EmptyState/EmptyState';
import { LoadingSpinner } from '../Loading/LoadingSpinner';

export interface Column<T extends object> {
  key: string;
  header: string;
  accessorFn?: (row: T) => unknown;
  accessorKey?: keyof T;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  sortFn?: (a: T, b: T) => number;
  filterable?: boolean;
  filterOptions?: { label: string; value: string }[];
  width?: string;
  className?: string;
  headerClassName?: string;
}

export interface Action<T extends object> {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  className?: string;
  danger?: boolean;
  disabled?: (row: T) => boolean;
  hidden?: (row: T) => boolean;
}

export interface DataTableProps<T extends object> {
  data: T[];
  columns: Column<T>[];
  actions?: Action<T>[];
  loading?: boolean;
  rowKey: keyof T | ((row: T) => string);
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  selectedRows?: T[];
  onSelectionChange?: (selected: T[]) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: { label: string; onClick: () => void };
  showHeader?: boolean;
  showPagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  showFilters?: boolean;
  className?: string;
  headerClassName?: string;
  rowClassName?: string | ((row: T) => string);
  stickyHeader?: boolean;
}

type SortDirection = 'asc' | 'desc' | null;

interface SortState {
  key: string;
  direction: SortDirection;
}

function defaultComparator<T>(a: T, b: T, key: keyof T): number {
  const aVal = a[key];
  const bVal = b[key];

  if (aVal == null && bVal == null) return 0;
  if (aVal == null) return 1;
  if (bVal == null) return -1;

  if (typeof aVal === 'number' && typeof bVal === 'number') {
    return aVal - bVal;
  }

  return String(aVal).localeCompare(String(bVal));
}

export function DataTable<T extends object>({
  data,
  columns,
  actions = [],
  loading = false,
  rowKey,
  onRowClick,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  emptyTitle = '暂无数据',
  emptyDescription,
  emptyAction,
  showHeader = true,
  showPagination = true,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  showFilters = true,
  className,
  headerClassName,
  rowClassName,
  stickyHeader = true,
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setCurrentPage(1);
  }, [filters, searchTerm]);

  const getRowKey = (row: T): string => {
    if (typeof rowKey === 'function') {
      return (rowKey as (row: T) => string)(row);
    }
    return String(row[rowKey as keyof T]);
  };

  const filteredData = useMemo(() => {
    let result = [...data];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter((row) =>
        columns.some((col) => {
          const value = col.accessorFn
            ? col.accessorFn(row)
            : col.accessorKey
              ? row[col.accessorKey]
              : null;
          return value != null && String(value).toLowerCase().includes(term);
        })
      );
    }

    Object.entries(filters).forEach(([key, filterValue]) => {
      if (filterValue) {
        result = result.filter((row) => {
          const column = columns.find((c) => c.key === key);
          if (!column) return true;
          const value = column.accessorFn
            ? column.accessorFn(row)
            : column.accessorKey
              ? row[column.accessorKey]
              : null;
          return String(value) === filterValue;
        });
      }
    });

    return result;
  }, [data, searchTerm, filters, columns]);

  const sortedData = useMemo(() => {
    if (sortState?.direction) {
      const column = columns.find((c) => c.key === sortState.key);
      if (column) {
        const comparator = column.sortFn ||
          ((a: T, b: T) =>
            column.accessorKey
              ? defaultComparator(a, b, column.accessorKey)
              : 0);
        return [...filteredData].sort((a, b) => {
          const result = comparator(a, b);
          return sortState.direction === 'asc' ? result : -result;
        });
      }
    }
    return filteredData;
  }, [filteredData, sortState, columns]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const totalPages = Math.ceil(sortedData.length / pageSize);

  const handleSort = (key: string) => {
    const column = columns.find((c) => c.key === key);
    if (!column?.sortable) return;

    setSortState((prev) => {
      if (prev?.key !== key) {
        return { key, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { key, direction: 'desc' };
      }
      return null;
    });
  };

  const handleFilter = (key: string, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const clearFilter = (key: string) => {
    setFilters((prev) => {
      const newFilters = { ...prev };
      delete newFilters[key];
      return newFilters;
    });
  };

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    if (selectedRows.length === paginatedData.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(paginatedData);
    }
  };

  const handleSelectRow = (row: T) => {
    if (!onSelectionChange) return;
    const key = getRowKey(row);
    const isSelected = selectedRows.some((r) => getRowKey(r) === key);
    if (isSelected) {
      onSelectionChange(selectedRows.filter((r) => getRowKey(r) !== key));
    } else {
      onSelectionChange([...selectedRows, row]);
    }
  };

  const isRowSelected = (row: T) => {
    const key = getRowKey(row);
    return selectedRows.some((r) => getRowKey(r) === key);
  };

  const renderCellValue = (row: T, column: Column<T>) => {
    if (column.cell) {
      return column.cell(row);
    }
    const value = column.accessorFn
      ? column.accessorFn(row)
      : column.accessorKey
        ? row[column.accessorKey]
        : null;
    return value != null ? String(value) : '-';
  };

  const getSortIcon = (column: Column<T>) => {
    if (!column.sortable) return null;
    if (sortState?.key !== column.key) {
      return <ChevronUp className="w-4 h-4 text-gray-300 group-hover:text-gray-400" />;
    }
    if (sortState.direction === 'asc') {
      return <ChevronUp className="w-4 h-4 text-primary-500" />;
    }
    return <ChevronDown className="w-4 h-4 text-primary-500" />;
  };

  const getFilteredColumns = columns.filter((c) => c.filterable && c.filterOptions);

  return (
    <div className={cn('bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden', className)}>
      {showHeader && (
        <div className={cn(
          'px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4',
          headerClassName
        )}>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {showFilters && (
              <div className="relative flex-1 max-w-sm min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200"
                />
              </div>
            )}
            {getFilteredColumns.map((column) => (
              <div key={column.key} className="relative">
                <select
                  value={filters[column.key] || ''}
                  onChange={(e) => handleFilter(column.key, e.target.value)}
                  className="pl-3 pr-8 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 appearance-none bg-white cursor-pointer"
                >
                  <option value="">{column.header}</option>
                  {column.filterOptions?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <Filter className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                {filters[column.key] && (
                  <button
                    onClick={() => clearFilter(column.key)}
                    className="absolute -right-1 -top-1 w-4 h-4 bg-gray-500 text-white rounded-full flex items-center justify-center hover:bg-gray-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="relative">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner text="加载中..." />
          </div>
        ) : sortedData.length === 0 ? (
          <EmptyState
            variant="search"
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead
                  className={cn(
                    'bg-gray-50',
                    stickyHeader && 'sticky top-0 z-10'
                  )}
                >
                  <tr>
                    {selectable && (
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={paginatedData.length > 0 && selectedRows.length === paginatedData.length}
                          onChange={handleSelectAll}
                          className="w-4 h-4 text-primary-500 border-gray-300 rounded focus:ring-primary-500"
                        />
                      </th>
                    )}
                    {columns.map((column) => (
                      <th
                        key={column.key}
                        className={cn(
                          'px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider',
                          column.sortable && 'cursor-pointer hover:bg-gray-100 select-none',
                          column.headerClassName
                        )}
                        style={{ width: column.width }}
                        onClick={() => handleSort(column.key)}
                      >
                        <div className="flex items-center gap-1 group">
                          {column.header}
                          {getSortIcon(column)}
                        </div>
                      </th>
                    ))}
                    {actions.length > 0 && (
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider w-20">
                        操作
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedData.map((row) => {
                    const rowKeyVal = getRowKey(row);
                    const isSelected = isRowSelected(row);
                    const visibleActions = actions.filter(
                      (action) => !action.hidden?.(row)
                    );

                    return (
                      <tr
                        key={rowKeyVal}
                        className={cn(
                          'transition-colors duration-150',
                          onRowClick && 'cursor-pointer hover:bg-primary-50/50',
                          isSelected && 'bg-primary-50',
                          typeof rowClassName === 'function'
                            ? rowClassName(row)
                            : rowClassName
                        )}
                        onClick={() => onRowClick?.(row)}
                      >
                        {selectable && (
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleSelectRow(row)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-4 h-4 text-primary-500 border-gray-300 rounded focus:ring-primary-500"
                            />
                          </td>
                        )}
                        {columns.map((column) => (
                          <td
                            key={column.key}
                            className={cn(
                              'px-4 py-3 text-sm text-gray-700 whitespace-nowrap',
                              column.className
                            )}
                          >
                            {renderCellValue(row, column)}
                          </td>
                        ))}
                        {actions.length > 0 && (
                          <td className="px-4 py-3 text-right">
                            <div className="relative">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenActionMenu(
                                    openActionMenu === rowKeyVal ? null : rowKeyVal
                                  );
                                }}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                              {openActionMenu === rowKeyVal && (
                                <>
                                  <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setOpenActionMenu(null)}
                                  />
                                  <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-30 animate-fade-in">
                                    {visibleActions.map((action) => (
                                      <button
                                        key={action.key}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          action.onClick(row);
                                          setOpenActionMenu(null);
                                        }}
                                        disabled={action.disabled?.(row)}
                                        className={cn(
                                          'w-full px-4 py-2 text-left text-sm transition-colors duration-150',
                                          'flex items-center gap-2',
                                          action.danger
                                            ? 'text-danger-600 hover:bg-danger-50'
                                            : 'text-gray-700 hover:bg-gray-50',
                                          action.disabled?.(row) &&
                                            'opacity-50 cursor-not-allowed'
                                        )}
                                      >
                                        {action.icon}
                                        {action.label}
                                      </button>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {showPagination && totalPages > 0 && (
              <div className="px-6 py-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>
                    共 {sortedData.length} 条记录
                  </span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  >
                    {pageSizeOptions.map((size) => (
                      <option key={size} value={size}>
                        {size} 条/页
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-3 py-1 text-sm font-medium text-gray-700">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default DataTable;
