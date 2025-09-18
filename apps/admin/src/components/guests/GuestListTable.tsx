'use client';

import { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnFiltersState,
  PaginationState,
} from '@tanstack/react-table';
import { ChevronDown, ChevronUp, MoreHorizontal, Edit3, Trash2, Mail, UserRoundCheck, XCircle, Clock } from 'lucide-react';
import clsx from 'clsx';
import Button from '../../lib/ui/Button';
import Badge from '../../lib/ui/Badge';
import { Guest, UpdateGuestData } from '../../lib/guestTypes';

interface GuestListTableProps {
  guests: Guest[];
  loading?: boolean;
  onEditGuest: (guest: Guest) => void;
  onDeleteGuest: (guestId: string) => void;
  onCheckIn: (guestId: string) => void;
  onResendInvite: (guestId: string) => void;
  onBulkAction: (action: string, guestIds: string[]) => void;
}

const columnHelper = createColumnHelper<Guest>();

export default function GuestListTable({
  guests,
  loading = false,
  onEditGuest,
  onDeleteGuest,
  onCheckIn,
  onResendInvite,
  onBulkAction,
}: GuestListTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  });
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            checked={table.getIsAllPageRowsSelected()}
            onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={row.getIsSelected()}
            onChange={(e) => row.toggleSelected(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
        ),
        size: 40,
      }),
      columnHelper.accessor('name', {
        header: 'Name',
        cell: (info) => {
          const guest = info.row.original;
          return (
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                {guest.name?.[0] || guest.email[0].toUpperCase()}
              </div>
              <div>
                <div className="font-medium text-gray-900">{guest.name}</div>
                {guest.company && (
                  <div className="text-sm text-gray-500">{guest.company}</div>
                )}
              </div>
            </div>
          );
        },
        size: 200,
      }),
      columnHelper.accessor('email', {
        header: 'Email',
        cell: (info) => (
          <div className="text-sm text-gray-900">{info.getValue()}</div>
        ),
        size: 200,
      }),
      columnHelper.accessor('role', {
        header: 'Role',
        cell: (info) => (
          <div className="text-sm text-gray-600">{info.getValue() || '-'}</div>
        ),
        size: 120,
      }),
      columnHelper.accessor('tags', {
        header: 'Tags',
        cell: (info) => {
          const tags = info.getValue() || [];
          return (
            <div className="flex flex-wrap gap-1">
              {tags.slice(0, 2).map((tag, index) => (
                <Badge key={index} variant="default" size="sm">
                  {tag}
                </Badge>
              ))}
              {tags.length > 2 && (
                <Badge variant="default" size="sm">
                  +{tags.length - 2}
                </Badge>
              )}
            </div>
          );
        },
        size: 150,
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => {
          const status = info.getValue();
          const statusConfig = {
            invited: { color: 'bg-blue-100 text-blue-800', label: 'Invited' },
            registered: { color: 'bg-green-100 text-green-800', label: 'Registered' },
            checked_in: { color: 'bg-emerald-100 text-emerald-800', label: 'Checked In' },
            declined: { color: 'bg-red-100 text-red-800', label: 'Declined' },
            pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
          };
          const config = statusConfig[status] || statusConfig.pending;
          return (
            <Badge className={config.color}>
              {config.label}
            </Badge>
          );
        },
        size: 100,
      }),
      columnHelper.accessor('rsvp', {
        header: 'RSVP',
        cell: (info) => {
          const rsvp = info.getValue();
          if (!rsvp) return <span className="text-gray-400">-</span>;
          const rsvpConfig = {
            yes: { color: 'bg-green-100 text-green-800', label: 'Yes' },
            no: { color: 'bg-red-100 text-red-800', label: 'No' },
            maybe: { color: 'bg-yellow-100 text-yellow-800', label: 'Maybe' },
            pending: { color: 'bg-gray-100 text-gray-800', label: 'Pending' },
          };
          const config = rsvpConfig[rsvp] || rsvpConfig.pending;
          return (
            <Badge className={config.color}>
              {config.label}
            </Badge>
          );
        },
        size: 100,
      }),
      columnHelper.accessor('lastEmailAt', {
        header: 'Last Email',
        cell: (info) => {
          const lastEmailAt = info.getValue();
          if (!lastEmailAt) return <span className="text-gray-400">-</span>;
          return (
            <div className="text-sm text-gray-600">
              {new Date(lastEmailAt).toLocaleDateString()}
            </div>
          );
        },
        size: 120,
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const guest = info.row.original;
          const isCheckedIn = guest.status === 'checked_in';
          
          return (
            <div className="flex items-center space-x-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEditGuest(guest)}
                className="h-8 w-8 p-0"
                title="Edit guest"
              >
                <Edit3 className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onCheckIn(guest.id)}
                className={clsx(
                  "h-8 w-8 p-0",
                  isCheckedIn 
                    ? "text-orange-600 hover:text-orange-700" 
                    : "text-green-600 hover:text-green-700"
                )}
                title={isCheckedIn ? "Undo check-in" : "Check-in guest"}
              >
                {isCheckedIn ? <Clock className="h-4 w-4" /> : <UserRoundCheck className="h-4 w-4" />}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onResendInvite(guest.id)}
                className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                title="Resend invite"
              >
                <Mail className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDeleteGuest(guest.id)}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                title="Delete guest"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          );
        },
        size: 140,
      }),
    ],
    [onEditGuest, onDeleteGuest, onResendInvite]
  );

  const table = useReactTable({
    data: guests,
    columns,
    state: {
      sorting,
      columnFilters,
      pagination,
      rowSelection,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
  });

  const selectedRows = table.getFilteredSelectedRowModel().rows;
  const selectedGuestIds = selectedRows.map(row => row.original.id);

  return (
    <div className="space-y-4">
      {/* Bulk Actions */}
      {selectedGuestIds.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-amber-800">
              {selectedGuestIds.length} guest{selectedGuestIds.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onBulkAction('invite', selectedGuestIds)}
              >
                Send Invites
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onBulkAction('resend', selectedGuestIds)}
              >
                Resend Invites
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onBulkAction('export', selectedGuestIds)}
              >
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => onBulkAction('delete', selectedGuestIds)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className={clsx(
                        'px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider',
                        header.column.getCanSort() && 'cursor-pointer hover:bg-gray-100'
                      )}
                      style={{ width: header.getSize() }}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <div className="flex items-center space-x-1">
                        <span>
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </span>
                        {header.column.getCanSort() && (
                          <div className="flex flex-col">
                            {header.column.getIsSorted() === 'asc' ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <div className="h-3 w-3" />
                            )}
                          </div>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-gray-600">Loading guests...</span>
                    </div>
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <div className="text-4xl mb-2">👥</div>
                      <p>No guests found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-6 py-4 whitespace-nowrap text-sm"
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200">
          <div className="flex-1 flex justify-between sm:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div className="flex items-center space-x-4">
              <p className="text-sm text-gray-700">
                Showing{' '}
                <span className="font-medium">
                  {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-medium">
                  {Math.min(
                    (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                    table.getFilteredRowModel().rows.length
                  )}
                </span>{' '}
                of{' '}
                <span className="font-medium">
                  {table.getFilteredRowModel().rows.length}
                </span>{' '}
                results
              </p>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-700">Rows per page:</span>
                <select
                  value={table.getState().pagination.pageSize}
                  onChange={(e) => table.setPageSize(Number(e.target.value))}
                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  {[25, 50, 100].map((pageSize) => (
                    <option key={pageSize} value={pageSize}>
                      {pageSize}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                First
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-700">
                Page {table.getState().pagination.pageIndex + 1} of{' '}
                {table.getPageCount()}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                Last
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
