import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { getState } from '../../db/store';
import { Button } from '../../components/ui';
import { gradesCsv } from '../../lib/exportGrades';
import { saveFile } from '../../lib/download';
import { todayISO } from '../../lib/dates';

export default function ExportButtons({ classId }: { classId: string }) {
  const nav = useNavigate();
  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Button variant="secondary" onClick={() => {
        const data = getState().data;
        const name = data.classes[classId]?.name.replace(/[^\w-]+/g, '_') ?? 'klasse';
        saveFile(new Blob([gradesCsv(data, classId)], { type: 'text/csv;charset=utf-8' }), `noten-${name}-${todayISO()}.csv`);
      }}><FileSpreadsheet size={18} /> CSV</Button>
      <Button variant="secondary" onClick={() => nav(`/klassen/${classId}/druck`)}><Printer size={18} /> PDF / Drucken</Button>
    </div>
  );
}
