import { Calendar, Lock, ShieldAlert, RefreshCw, ArrowLeftRight, Clock } from 'lucide-react'

export default function Periods() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-syne text-2xl font-bold text-text-primary">Логика периодов</h1>
        <p className="text-sm text-text-muted mt-1">
          Как работают отчётные периоды в v0.3.1
        </p>
      </div>

      {/* Что такое период */}
      <Section title="Что такое период" icon={<Calendar size={16} />}>
        <p className="text-sm text-text-muted leading-relaxed">
          Период — это календарный месяц. Все задачи, метрики и оценки хранятся
          в разрезе периодов, что позволяет видеть историю эффективности и сравнивать месяцы.
        </p>
        <div className="border border-border rounded-xl overflow-hidden bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Тип периода</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Описание</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-text-muted">Редактирование задач</th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  type: 'Текущий',
                  desc: 'Месяц, включающий сегодняшнюю дату. Всегда один.',
                  edit: true,
                  badge: 'bg-accent/10 text-accent border-accent/20',
                },
                {
                  type: 'Открытый (прошлый)',
                  desc: 'Прошедший месяц, который ещё не закрыли вручную.',
                  edit: true,
                  badge: 'bg-success/10 text-success border-success/20',
                },
                {
                  type: 'Закрытый',
                  desc: 'Данные заморожены. Задачи нельзя менять.',
                  edit: false,
                  badge: 'bg-surface-2 text-text-muted border-border',
                },
              ].map(({ type, desc, edit, badge }) => (
                <tr key={type} className="border-b border-border/60 last:border-0 hover:bg-surface-2/50 transition-colors">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 font-medium text-xs px-2.5 py-1 rounded-lg border ${badge}`}>
                      {!edit && <Lock size={10} />}
                      {type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-text-muted">{desc}</td>
                  <td className="px-4 py-3 text-center">
                    {edit
                      ? <span className="text-success text-xs font-semibold">Да</span>
                      : <span className="text-danger text-xs font-semibold">Нет</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-text-muted">
          Будущие периоды не создаются заранее — они появляются автоматически по мере необходимости.
        </p>
      </Section>

      {/* Принадлежность задачи к периоду */}
      <Section title="Как задача привязывается к периоду" icon={<ArrowLeftRight size={16} />}>
        <p className="text-sm text-text-muted leading-relaxed">
          Задача принадлежит периоду по своему <strong className="text-text-primary">дедлайну</strong>,
          а не по дате закрытия или создания. Это ключевое правило.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <ExampleCard
            label="Правило"
            content="Задача с дедлайном 15 марта → период «Март», даже если закрыта в апреле"
            color="info"
          />
          <ExampleCard
            label="Почему так"
            content="Просроченная задача учитывается там, где её ждали — в правильном периоде"
            color="success"
          />
        </div>
        <p className="text-sm text-text-muted leading-relaxed">
          При создании или изменении задачи поле <Code>reporting_period_id</Code> вычисляется
          автоматически по дедлайну — вручную его задать нельзя.
        </p>
      </Section>

      {/* Автосоздание */}
      <Section title="Автоматическое создание периодов" icon={<RefreshCw size={16} />}>
        <p className="text-sm text-text-muted leading-relaxed">
          Периоды создаются «на лету» — когда система встречает дату, для которой ещё нет записи.
        </p>
        <div className="bg-surface-2 border border-border rounded-xl p-5">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Алгоритм</div>
          <ol className="space-y-2">
            {[
              'Взять дедлайн задачи (или текущую дату)',
              'Вычислить начало месяца: 1-е число, 00:00',
              'Найти запись в базе с этим period_start',
              'Если нашли — вернуть существующий период',
              'Если нет — создать новый с is_closed = false и вернуть его',
            ].map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-text-muted">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-accent/15 border border-accent/25 text-accent text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <p className="text-xs text-text-muted">
          Этот алгоритм срабатывает при сохранении задачи, при расчёте метрик и при запросе
          дашборда за конкретный месяц.
        </p>
      </Section>

      {/* Закрытие */}
      <Section title="Закрытие периода" icon={<Lock size={16} />}>
        <p className="text-sm text-text-muted leading-relaxed">
          Закрытие — <strong className="text-text-primary">необратимое</strong> действие, которое замораживает данные за месяц.
          Выполняется вручную руководителем через кнопку на дашборде.
        </p>
        <div className="space-y-3">
          <ConditionBlock
            label="Когда можно закрыть"
            items={[
              'Период уже завершён (конец месяца < сегодняшней даты)',
              'Период ещё не закрыт (is_closed = false)',
              'Это не текущий период',
            ]}
            color="success"
          />
          <ConditionBlock
            label="Когда нельзя закрыть"
            items={[
              'Текущий месяц (он ещё не закончился)',
              'Уже закрытый период (повторное закрытие невозможно)',
            ]}
            color="danger"
          />
        </div>
        <div className="bg-surface-2 border border-border rounded-xl p-5">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Что происходит при закрытии</div>
          <ol className="space-y-2">
            {[
              'Финальный пересчёт всех метрик и оценок за этот период',
              'Установка флага is_closed = true в базе данных',
              'Обновление UI — иконка замка рядом с названием периода',
            ].map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-text-muted">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-warning/15 border border-warning/25 text-warning text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* Защита от редактирования */}
      <Section title="Защита закрытых периодов" icon={<ShieldAlert size={16} />}>
        <p className="text-sm text-text-muted leading-relaxed">
          После закрытия данные периода защищены на двух уровнях одновременно.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface-2 border border-border rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">API (бэкенд)</div>
            <p className="text-xs text-text-muted leading-relaxed">
              Любой запрос на создание, редактирование или удаление задачи с дедлайном
              в закрытом периоде возвращает <Code>403 Forbidden</Code>.
            </p>
          </div>
          <div className="bg-surface-2 border border-border rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-text-muted uppercase tracking-wider">UI (фронтенд)</div>
            <p className="text-xs text-text-muted leading-relaxed">
              Кнопки «Редактировать» и «Удалить» задачу отключены. Кнопка «Добавить задачу»
              неактивна. При наведении — подсказка «Период закрыт».
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-4 bg-info/5 border border-info/20 rounded-xl">
          <span className="flex-shrink-0 text-info mt-0.5"><ShieldAlert size={15} /></span>
          <p className="text-sm text-text-muted">
            Защита работает независимо: даже если обойти UI, API всё равно отклонит запрос.
          </p>
        </div>
      </Section>

      {/* Навигация */}
      <Section title="Навигация по периодам" icon={<Clock size={16} />}>
        <p className="text-sm text-text-muted leading-relaxed">
          Переключатель периодов отображается на дашборде и на карточке сотрудника.
          Выбранный период сохраняется в URL как параметр <Code>?periodId=...</Code>.
        </p>
        <div className="bg-surface-2 border border-border rounded-xl p-5">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-4">Логика стрелок</div>
          <div className="space-y-3">
            {[
              { arrow: '←', label: 'Назад (в прошлое)', rule: 'Активна, если есть более старый период в базе. Отключается на самом старом.' },
              { arrow: '→', label: 'Вперёд (в будущее)', rule: 'Активна, если выбранный период не является текущим. Нельзя листать вперёд за текущий месяц.' },
            ].map(({ arrow, label, rule }) => (
              <div key={arrow} className="flex items-start gap-3">
                <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-surface border border-border text-text-primary font-mono font-bold text-base flex items-center justify-center">
                  {arrow}
                </span>
                <div>
                  <div className="text-sm font-medium text-text-primary">{label}</div>
                  <p className="text-xs text-text-muted mt-0.5">{rule}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-sm text-text-muted leading-relaxed">
          Ссылкой с параметром <Code>?periodId=...</Code> можно поделиться — при открытии
          отобразится именно тот период. Без параметра всегда открывается текущий месяц.
        </p>
      </Section>

      {/* Сотрудники без данных */}
      <Section title="Сотрудники без данных за период">
        <p className="text-sm text-text-muted leading-relaxed">
          Если у сотрудника нет задач в выбранном периоде (например, он был нанят позже),
          строка всё равно отображается в таблице — но с пустыми значениями.
        </p>
        <div className="border border-border rounded-xl overflow-hidden bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Поле</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Отображение</th>
              </tr>
            </thead>
            <tbody>
              {[
                { field: 'Метрики (каждая)', display: 'Серая плашка «—»' },
                { field: 'Итоговый балл', display: 'Серая плашка «—»' },
                { field: 'Покрытие', display: '«—»' },
                { field: 'Список задач', display: 'Пустое состояние «Нет задач за {месяц}»' },
              ].map(({ field, display }) => (
                <tr key={field} className="border-b border-border/60 last:border-0 hover:bg-surface-2/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-sm text-text-primary">{field}</td>
                  <td className="px-4 py-3 text-xs text-text-muted">{display}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-text-muted">
          Сотрудник не скрывается из списка — это помогает видеть полный состав команды
          в любом историческом периоде.
        </p>
      </Section>

      {/* Пересчёт */}
      <Section title="Когда пересчитываются метрики периода">
        <ul className="space-y-2">
          {[
            'При создании, редактировании или удалении задачи — пересчитываются метрики этого сотрудника за период задачи',
            'При ручном нажатии «Пересчитать» на дашборде — полный пересчёт всех сотрудников за выбранный период',
            'При закрытии периода — финальный пересчёт всех сотрудников за этот период',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-text-muted">
              <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-accent mt-2" />
              {item}
            </li>
          ))}
        </ul>
        <div className="flex items-start gap-2 text-xs text-text-muted bg-surface-2 border border-border rounded-xl px-4 py-3 mt-2">
          <Lock size={12} className="flex-shrink-0 mt-0.5 text-text-muted/60" />
          Закрытые периоды не пересчитываются никогда — даже кнопкой «Пересчитать».
        </div>
      </Section>

      {/* Ограничения */}
      <Section title="Известные ограничения v0.3.1">
        <ul className="space-y-2">
          {[
            'Закрытие периодов — только вручную. Автоматическое закрытие по расписанию появится позже.',
            'Нельзя «переоткрыть» закрытый период через UI. Только через базу данных.',
            'Только месяц. Кварталы и недели — отдельная задача.',
            'Графики и тренды по периодам отсутствуют — это v0.3.2.',
            'Если изменить дедлайн задачи так, что она уйдёт в другой период — задача переезжает. Если новый период закрыт, API вернёт ошибку.',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-text-muted">
              <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-warning mt-2" />
              {item}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-surface border border-border rounded-2xl p-6 space-y-4">
      <h2 className="font-syne font-semibold text-text-primary text-base flex items-center gap-2">
        {icon && <span className="text-accent">{icon}</span>}
        {title}
      </h2>
      {children}
    </section>
  )
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="font-mono text-xs bg-surface-2 border border-border px-1.5 py-0.5 rounded text-accent">
      {children}
    </code>
  )
}

type Color = 'success' | 'info' | 'warning' | 'danger'

const colorMap: Record<Color, { text: string; bg: string; border: string }> = {
  success: { text: 'text-success', bg: 'bg-success/10', border: 'border-success/30' },
  info:    { text: 'text-info',    bg: 'bg-info/10',    border: 'border-info/30'    },
  warning: { text: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30' },
  danger:  { text: 'text-danger',  bg: 'bg-danger/10',  border: 'border-danger/30'  },
}

function ExampleCard({ label, content, color }: { label: string; content: string; color: Color }) {
  const c = colorMap[color]
  return (
    <div className={`rounded-xl border p-4 ${c.bg} ${c.border}`}>
      <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${c.text}`}>{label}</div>
      <p className="text-xs text-text-muted leading-relaxed">{content}</p>
    </div>
  )
}

function ConditionBlock({ label, items, color }: { label: string; items: string[]; color: Color }) {
  const c = colorMap[color]
  return (
    <div className={`rounded-xl border p-4 ${c.bg} ${c.border}`}>
      <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${c.text}`}>{label}</div>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-text-muted">
            <span className={`flex-shrink-0 w-1.5 h-1.5 rounded-full ${color === 'success' ? 'bg-success' : 'bg-danger'} mt-1.5`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}
