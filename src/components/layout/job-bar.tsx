import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { allocatedFor } from '@/lib/cutting';
import { niceDate } from '@/lib/format';
import { useApp } from '@/state/app-store';

/** Job picker shared by Job Material List, Manual Cutting and Cutting Schedule. */
export function JobBar() {
  const { jobs, jobIdx, setJobIdx, job, drafts, schedules } = useApp();
  const sched = schedules[job.id];
  const draft = drafts[job.id];

  let status = 'Not started';
  let tone: 'default' | 'pos' | 'warn' = 'default';
  if (sched) {
    status = 'Inventory updated ' + niceDate(sched.date);
    tone = 'pos';
  } else if (draft?.batches.length) {
    const done = job.materials.filter((m) => allocatedFor(draft.batches, m.key) >= m.count).length;
    status = `Cutting in progress · ${done} / ${job.materials.length} lines`;
    tone = 'warn';
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-2.5 py-2">
      <label htmlFor="job-sel" className="pr-0.5 text-xs font-medium text-muted-foreground">
        Job
      </label>
      <IconButton bordered aria-label="Previous job" onClick={() => setJobIdx(jobIdx - 1)} disabled={jobIdx === 0}>
        <ChevronLeft aria-hidden />
      </IconButton>
      <Select
        id="job-sel"
        className="w-[360px] max-w-full font-semibold max-sm:w-full"
        value={String(jobIdx)}
        onChange={(e) => setJobIdx(Number(e.target.value))}
        options={jobs.map((j, i) => ({ value: String(i), label: `${j.id}  —  ${j.customer}` }))}
      />
      <IconButton
        bordered
        aria-label="Next job"
        onClick={() => setJobIdx(jobIdx + 1)}
        disabled={jobIdx === jobs.length - 1}
      >
        <ChevronRight aria-hidden />
      </IconButton>
      <span className="whitespace-nowrap text-xs text-muted-foreground">
        {jobIdx + 1} of {jobs.length}
      </span>
      <span className="min-w-0 truncate text-[13px] text-muted-foreground">
        Customer <b className="font-semibold text-foreground">{job.customer}</b>
      </span>
      <span className="flex-1" />
      <Badge tone={tone}>{status}</Badge>
    </div>
  );
}
