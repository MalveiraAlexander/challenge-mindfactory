'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Typography } from '@mui/material';
import TramiteTable from './TramiteTable';
import TramiteFilters from './TramiteFilters';
import { LoadingState, ErrorState } from './StateViews';
import { listTramites, listAreas, type TramiteFilters as Filters } from '@/lib/services';
import type { Tramite, Area } from '@/lib/types';
import type { Portal } from '@/lib/storage';
import { HttpError } from '@/lib/apiClient';

interface Props {
  portal: Portal;
  title: string;
  detailBase: string; // e.g. '/interno/tramites'
}

const EMPTY: Filters = {};

export default function TramiteListView({ portal, title, detailBase }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [items, setItems] = useState<Tramite[]>([]);
  const [total, setTotal] = useState(0);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (portal === 'internal') {
      listAreas()
        .then(setAreas)
        .catch(() => undefined);
    }
  }, [portal]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listTramites(portal, { ...applied, page: page + 1, pageSize });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof HttpError ? err.message : 'Error al cargar los trámites');
    } finally {
      setLoading(false);
    }
  }, [portal, applied, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApply = () => {
    setPage(0);
    setApplied(draft);
  };
  const handleClear = () => {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setPage(0);
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        {title}
      </Typography>
      <TramiteFilters
        value={draft}
        areas={areas}
        showAreaFilter={portal === 'internal'}
        onChange={setDraft}
        onApply={handleApply}
        onClear={handleClear}
      />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <TramiteTable
          items={items}
          total={total}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => {
            setPageSize(s);
            setPage(0);
          }}
          onRowClick={(t) => router.push(`${detailBase}/${t.id}`)}
        />
      )}
    </Box>
  );
}
