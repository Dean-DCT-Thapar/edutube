'use client'
// A teacher's course page as it is on main (its look is not changed here), with the new Insights part.
import AddRounded from '@mui/icons-material/AddRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import BookRounded from '@mui/icons-material/BookRounded';
import ExpandLessRounded from '@mui/icons-material/ExpandLessRounded';
import GroupRounded from '@mui/icons-material/GroupRounded';
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded';
import SwapVertRounded from '@mui/icons-material/SwapVertRounded';
import TrendingUpRounded from '@mui/icons-material/TrendingUpRounded';
import { ColumnChart } from './charts';
import { DataTable, DropOff, Empty, Figures, NoData, Ranked, Section } from './parts';
import { hours, num, plural } from './format';
import { addDays, shortDate, spanText } from './dates';
import { TEACHER_COURSE as COURSE, courseTopLectures, lectureDropOff } from './fixtures/content';
import PeriodPicker from './Period';
import { DailyLine, WhenBusy, kpiItems } from './Overview';

const CARDS = [
    ['Enrolled Students', COURSE.stats.enrolled, GroupRounded, 'bg-blue-50', 'text-blue-600'],
    ['Active Students', COURSE.stats.active, TrendingUpRounded, 'bg-green-50', 'text-green-600'],
    ['Chapters', COURSE.stats.chapters, BookRounded, 'bg-purple-50', 'text-purple-600'],
    ['Lectures', COURSE.stats.lectures, PlayCircleOutlineRounded, 'bg-orange-50', 'text-orange-600'],
];

function Insights({ data, period, onPeriod, weeks, onWeeks, lecture, onLecture }) {
    const { range } = data;
    const empty = data.weekly.length === 0;
    const top = empty ? data.top_lectures : courseTopLectures(range.from, range.to);
    const week = (w) => `Week of ${spanText(w.week, addDays(w.week, 6), false)}`;
    return (
        <section className="an-insights" aria-label="Insights">
            <div className="an-insights-head">
                <div>
                    <h2>Insights</h2>
                    <p>{spanText(range.from, range.to)}. Recorded from {shortDate(data.visits_from)}. “–” means not known, or fewer than 5 students.</p>
                </div>
                <PeriodPicker now={period} onPick={onPeriod} />
            </div>
            <Figures items={kpiItems(data.kpis, period.label, { label: 'New enrolments', of: data.kpis.new_enrolments })} wide={5} />
            {empty ? <NoData startedOn={data.recording_started_on} /> : (
                <>
                    <WhenBusy heatmap={data.heatmap} weeks={weeks} onWeeks={onWeeks} title="When your students are here" />
                    <div className="an-two">
                        <DailyLine daily={data.daily} />
                        <Section
                            title="Active students each week"
                            table={<DataTable label="Active students each week" rows={[...data.weekly].reverse()} rowKey={(w) => w.week} columns={[{ key: 'w', label: 'Week', show: week }, { key: 'a', label: 'Active students', num: true, show: (w) => num(w.active_students) }]} />}
                        >
                            <ColumnChart
                                label="Active students each week" points={data.weekly} height={260} xEvery={64}
                                series={[{ key: 'active_students', label: 'active students', color: 'var(--an-1)' }]}
                                xLabel={(w) => shortDate(w.week)} tipTitle={week}
                                tipNote={(w) => (w.days < 7 ? `Only ${w.days} of its days are counted` : undefined)}
                            />
                        </Section>
                    </div>
                    <Section title="Lectures watched" sub="Different students. Open one to see where they stop watching.">
                        <Ranked
                            rows={top.by_viewers} value={(l) => l.viewers} format={num} name={(l) => l.title}
                            sub={(l) => `${plural(l.plays, 'play')} · ${hours(l.watch_seconds)} watched`}
                            openId={lecture} onOpen={onLecture} detail={(l) => <DropOff data={lectureDropOff(l.id, range.from, range.to)} />}
                        />
                        {!top.by_viewers.length && <Empty title="Nothing to show for these days" />}
                        {top.other && <p className="an-foot">{plural(top.other.lectures, 'more lecture')} had fewer than 5 students each: {num(top.other.plays)} plays together.</p>}
                    </Section>
                </>
            )}
        </section>
    );
}

export default function Teacher(props) {
    const { chapter } = COURSE;
    return (
        <div className="space-y-6">
            <div>
                <span className="inline-flex items-center text-sm text-gray-600 mb-4"><ArrowBackRounded className="mr-1" style={{ fontSize: 18 }} />Back to My Courses</span>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{COURSE.title}</h1>
                        <p className="mt-1 text-sm text-gray-600">{COURSE.label}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                        <button type="button" className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white">
                            <TrendingUpRounded className="mr-1.5 text-gray-400 text-base" />Analytics
                        </button>
                        <button type="button" className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600">
                            <AddRounded className="mr-1.5 text-base" />Add Chapter
                        </button>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {CARDS.map(([title, value, Icon, bg, text]) => (
                    <div key={title} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center">
                            <div className={`p-3 rounded-lg ${bg}`}><Icon className={`text-2xl ${text}`} /></div>
                            <div className="ml-3 min-w-0">
                                <p className="text-sm font-medium text-gray-600 truncate">{title}</p>
                                <p className="text-2xl font-bold text-gray-900">{value}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <Insights {...props} />
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center">
                <SwapVertRounded className="text-blue-600 mr-2 shrink-0" />
                <p className="text-sm text-blue-800">
                    <strong>Tip:</strong> Use the ↑ ↓ arrows to reorder chapters and lectures. Moving a lecture past the first or last
                    position in its chapter will carry it into the adjacent chapter.
                </p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                <div className="flex items-center px-6 py-4 bg-gray-50 border-b border-gray-200">
                    <ExpandLessRounded className="text-gray-400 mr-3 shrink-0" />
                    <BookRounded className="text-primary-600 mr-3 shrink-0" />
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-gray-500">Chapter {chapter.number}</p>
                        <p className="font-semibold text-gray-900">{chapter.name}</p>
                    </div>
                </div>
                <div className="divide-y divide-gray-100">
                    {chapter.lectures.map((name, i) => (
                        <div key={name} className="flex items-start space-x-4 p-6">
                            <div className="w-32 h-20 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                                <PlayCircleOutlineRounded className="text-gray-400" style={{ fontSize: 32 }} />
                            </div>
                            <div className="min-w-0">
                                <span className="bg-primary-100 text-primary-800 text-xs font-medium px-2 py-0.5 rounded">Lecture {i + 1}</span>
                                <h4 className="font-semibold text-gray-900 mt-1.5">{name}</h4>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
