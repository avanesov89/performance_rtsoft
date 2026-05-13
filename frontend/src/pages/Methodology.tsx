export default function Methodology() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-syne text-2xl font-bold text-text-primary">Методология расчёта</h1>
        <p className="text-sm text-text-muted mt-1">
          Как считается итоговая оценка эффективности сотрудника в v0.2
        </p>
      </div>

      {/* Общий принцип */}
      <Section title="Итоговая оценка">
        <p className="text-sm text-text-muted leading-relaxed">
          Итоговый балл сотрудника — взвешенное среднее трёх нормализованных метрик.
          Каждая метрика приводится к шкале 0–100, затем суммируется с учётом веса.
        </p>
        <FormulaBlock>
          {'total_score = Σ(normalized_i × weight_i) / Σ(weight_i)'}
        </FormulaBlock>
        <p className="text-sm text-text-muted leading-relaxed">
          Если часть метрик недостоверна (мало данных), знаменатель уменьшается до суммы
          весов только достоверных метрик — это{' '}
          <strong className="text-text-primary">метод эффективного веса</strong>.
          Сотрудник не наказывается за отсутствие данных по одной метрике.
        </p>
        <div className="rounded-xl border border-border bg-surface-2/60 px-5 py-4 text-sm space-y-1">
          <div className="font-medium text-text-primary mb-2">Пример:</div>
          <div className="font-mono text-xs text-text-muted space-y-1">
            <div>estimate_accuracy: 72 × 40 = 2880</div>
            <div>rework_ratio: 55 × 35 = 1925</div>
            <div>deadline_hit_ratio: 75 × 25 = 1875</div>
            <div className="pt-1 border-t border-border mt-1">total_score = 6680 / 100 = <strong className="text-text-primary">66.8</strong></div>
          </div>
        </div>
      </Section>

      {/* Веса */}
      <Section title="Веса метрик">
        <p className="text-sm text-text-muted mb-4">
          Веса отражают вклад каждой метрики в итоговую оценку. Сумма весов всегда равна 100%.
        </p>
        <div className="border border-border rounded-xl overflow-hidden bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-2 border-b border-border">
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Метрика</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Вес</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Обоснование</th>
              </tr>
            </thead>
            <tbody>
              {[
                { code: 'estimate_accuracy', label: 'Точность оценки', weight: 40, reason: 'Ключевой навык планирования — основа предсказуемого спринта' },
                { code: 'rework_ratio', label: 'Возвраты задач', weight: 35, reason: 'Прямой показатель качества: чем меньше возвратов, тем лучше' },
                { code: 'deadline_hit_ratio', label: 'Дедлайны', weight: 25, reason: 'Важно, но может зависеть от внешних факторов' },
              ].map(({ label, weight, reason }) => (
                <tr key={label} className="border-b border-border/60 last:border-0 hover:bg-surface-2/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-text-primary">{label}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center font-mono font-semibold text-sm px-3 py-0.5 rounded-lg border text-accent bg-accent/10 border-accent/20">
                      {weight}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-text-muted">{reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Метрика 1 */}
      <Section title="Метрика 1: Точность оценки (estimate_accuracy)">
        <p className="text-sm text-text-muted leading-relaxed">
          Насколько точно сотрудник оценивает время на задачи. Измеряется как среднее
          отношение фактических часов к плановым по всем закрытым задачам периода.
        </p>
        <FormulaBlock>
          raw = mean(actual_hours / estimate_hours){'\n'}
          {'   '}— по закрытым задачам с заполненными полями часов
        </FormulaBlock>
        <p className="text-sm text-text-muted mb-3">
          Значение 1.0 означает идеальное совпадение. Нормализация переводит отклонение
          в балл 0–100:
        </p>
        <NormTable rows={[
          { range: '0.85 – 1.15', desc: 'Идеальная точность (±15%)', score: 100, color: 'success' },
          { range: '0.70 – 0.85', desc: 'Чуть быстрее ожидаемого', score: 90, color: 'success' },
          { range: '1.15 – 1.30', desc: 'Немного дольше (15–30%)', score: 85, color: 'success' },
          { range: '0.50 – 0.70', desc: 'Значительно быстрее', score: 75, color: 'info' },
          { range: '1.30 – 1.50', desc: 'Дольше на 30–50%', score: 65, color: 'info' },
          { range: '0.30 – 0.50', desc: 'Очень быстро (под-оценка)', score: 55, color: 'warning' },
          { range: '1.50 – 2.00', desc: 'В 1.5–2 раза дольше', score: 40, color: 'warning' },
          { range: '≤ 0.30', desc: 'Аномально быстро', score: 30, color: 'danger' },
          { range: '≥ 2.00', desc: 'Более чем в 2 раза дольше', score: 15, color: 'danger' },
        ]} />
      </Section>

      {/* Метрика 2 */}
      <Section title="Метрика 2: Возвраты задач (rework_ratio)">
        <p className="text-sm text-text-muted leading-relaxed">
          Среднее количество возвратов задачи в работу (из ревью или тестирования).
          Считается по всем закрытым задачам периода.
        </p>
        <FormulaBlock>
          raw = sum(returns_count) / count(закрытые задачи)
        </FormulaBlock>
        <NormTable rows={[
          { range: '= 0',      desc: 'Ни одного возврата', score: 100, color: 'success' },
          { range: '≤ 0.3',    desc: 'Редкие возвраты', score: 90, color: 'success' },
          { range: '≤ 0.6',    desc: 'Менее раза на задачу', score: 75, color: 'success' },
          { range: '≤ 1.0',    desc: 'В среднем 1 возврат', score: 60, color: 'info' },
          { range: '≤ 1.5',    desc: 'Полтора возврата на задачу', score: 45, color: 'warning' },
          { range: '≤ 2.0',    desc: 'Два возврата в среднем', score: 30, color: 'warning' },
          { range: '≤ 3.0',    desc: 'До трёх возвратов', score: 15, color: 'danger' },
          { range: '> 3.0',    desc: 'Более трёх возвратов', score: 0, color: 'danger' },
        ]} />
      </Section>

      {/* Метрика 3 */}
      <Section title="Метрика 3: Дедлайны (deadline_hit_ratio)">
        <p className="text-sm text-text-muted leading-relaxed">
          Доля задач, закрытых не позже дедлайна. Считается только по закрытым задачам
          (открытые и просроченные незакрытые не учитываются в числителе).
        </p>
        <FormulaBlock>
          raw = задачи_в_срок / задачи_закрытые
        </FormulaBlock>
        <NormTable rows={[
          { range: '= 100%',   desc: 'Все задачи в срок', score: 100, color: 'success' },
          { range: '≥ 90%',    desc: '9 из 10 в срок', score: 90, color: 'success' },
          { range: '≥ 80%',    desc: '8 из 10 в срок', score: 75, color: 'success' },
          { range: '≥ 70%',    desc: '7 из 10 в срок', score: 60, color: 'info' },
          { range: '≥ 60%',    desc: '6 из 10 в срок', score: 45, color: 'warning' },
          { range: '≥ 50%',    desc: 'Каждая вторая', score: 30, color: 'warning' },
          { range: '≥ 30%',    desc: 'Менее половины', score: 15, color: 'danger' },
          { range: '< 30%',    desc: 'Большинство просрочено', score: 0, color: 'danger' },
        ]} />
      </Section>

      {/* Достоверность */}
      <Section title="Достоверность метрик и оценки">
        <p className="text-sm text-text-muted leading-relaxed mb-4">
          Метрика считается <strong className="text-text-primary">достоверной</strong>, если
          для её расчёта накоплено достаточно данных. Для всех трёх метрик порог — не менее
          3 закрытых задач.
        </p>
        <div className="space-y-3">
          {[
            { label: 'is_reliable (метрика)', formula: 'data_points_count ≥ 3', desc: 'Если меньше — метрика не участвует в итоговой оценке' },
            { label: 'coverage_ratio', formula: 'метрик_рассчитано / метрик_всего × 100', desc: 'Процент покрытия профиля метрик' },
            { label: 'is_reliable (оценка)', formula: 'coverage_ratio ≥ 60%', desc: 'Если покрытие ниже 60% — оценка отображается с предупреждением' },
          ].map(({ label, formula, desc }) => (
            <div key={label} className="bg-surface-2/60 border border-border rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 mb-1">
                <Code>{label}</Code>
                <span className="text-xs text-text-muted">=</span>
                <Code>{formula}</Code>
              </div>
              <p className="text-xs text-text-muted">{desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 p-4 bg-surface-2 border border-border rounded-xl text-sm text-text-muted">
          <strong className="text-text-primary">Пример частичного покрытия:</strong>{' '}
          Если estimate_accuracy недостоверна (мало задач с заполненными часами),
          но rework_ratio и deadline_hit_ratio достоверны — итог рассчитается из двух метрик
          с суммарным весом 60%, coverage_ratio = 67%, is_reliable = true.
        </div>
      </Section>

      {/* Шкала интерпретации */}
      <Section title="Шкала интерпретации оценки">
        <p className="text-sm text-text-muted mb-4">
          Итоговый балл и каждая метрика окрашивается в цвет зоны:
        </p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { range: '80 – 100', label: 'Высокая', color: 'success', desc: 'Стабильный результат по всем метрикам.' },
            { range: '60 – 79',  label: 'Нормальная', color: 'info', desc: 'Небольшие отклонения, в целом хорошо.' },
            { range: '40 – 59',  label: 'Зона внимания', color: 'warning', desc: 'Заметные проблемы, требующие внимания.' },
            { range: '0 – 39',   label: 'Низкая', color: 'danger', desc: 'Систематические проблемы.' },
          ].map(({ range, label, color, desc }) => (
            <ZoneCard key={range} range={range} label={label} color={color as Color} desc={desc} />
          ))}
        </div>
        <div className="mt-3 flex items-start gap-3 p-4 bg-surface-2 border border-border rounded-xl">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-100 border border-gray-300 flex items-center justify-center mt-0.5">
            <span className="text-gray-500 font-mono text-sm font-semibold">—</span>
          </div>
          <div>
            <p className="text-sm font-medium text-text-primary">Нет данных / Недостоверно</p>
            <p className="text-xs text-text-muted mt-0.5">
              Серый цвет — у метрики менее 3 закрытых задач, либо нет данных вовсе.
            </p>
          </div>
        </div>
      </Section>

      {/* Триггеры */}
      <Section title="Когда пересчитываются метрики и оценка">
        <ul className="space-y-2">
          {[
            'При создании, редактировании или удалении задачи у сотрудника',
            'При создании нового сотрудника',
            'При нажатии «Пересчитать» на дашборде — полный пересчёт по всем сотрудникам периода',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-text-muted">
              <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-accent mt-2" />
              {item}
            </li>
          ))}
        </ul>
        <p className="text-xs text-text-muted mt-3 pl-3.5">
          Пересчёт синхронный — выполняется в рамках того же HTTP-запроса.
        </p>
      </Section>

      {/* Ограничения */}
      <Section title="Известные ограничения v0.2">
        <ul className="space-y-2">
          {[
            'Один период — нет динамики во времени и сравнения с прошлыми месяцами. Появится в v0.3.',
            'Веса метрик настраиваются только через сидер, UI настройки нет.',
            'Пороги нормализации зашиты в код, не настраиваются через UI.',
            'Возвраты задач — единое число без разбивки по источнику (ревью / тест).',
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-surface border border-border rounded-2xl p-6 space-y-4">
      <h2 className="font-syne font-semibold text-text-primary text-base">{title}</h2>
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

function FormulaBlock({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-surface-2 border border-border rounded-xl px-5 py-4 font-mono text-sm text-text-primary whitespace-pre-line text-center">
      {children}
    </div>
  )
}

type Color = 'success' | 'info' | 'warning' | 'danger'

const colorMap: Record<Color, { text: string; bg: string; border: string }> = {
  success: { text: 'text-success', bg: 'bg-success/10', border: 'border-success/30' },
  info:    { text: 'text-info',    bg: 'bg-info/10',    border: 'border-info/30'    },
  warning: { text: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30' },
  danger:  { text: 'text-danger',  bg: 'bg-danger/10',  border: 'border-danger/30'  },
}

function ScorePill({ score, color }: { score: number; color: Color }) {
  const c = colorMap[color]
  return (
    <span className={`inline-flex items-center font-mono font-semibold text-sm px-3 py-0.5 rounded-lg border ${c.text} ${c.bg} ${c.border}`}>
      {score}
    </span>
  )
}

function NormTable({ rows }: { rows: Array<{ range: string; desc: string; score: number; color: Color }> }) {
  return (
    <div className="border border-border rounded-xl overflow-hidden bg-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-2 border-b border-border">
            <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Диапазон</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Описание</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted">Балл</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ range, desc, score, color }, i) => (
            <tr key={i} className="border-b border-border/60 last:border-0 hover:bg-surface-2/50 transition-colors">
              <td className="px-4 py-3 font-mono text-text-primary text-xs">{range}</td>
              <td className="px-4 py-3 text-xs text-text-muted">{desc}</td>
              <td className="px-4 py-3"><ScorePill score={score} color={color} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ZoneCard({ range, label, color, desc }: { range: string; label: string; color: Color; desc: string }) {
  const c = colorMap[color]
  return (
    <div className={`rounded-xl border p-4 ${c.bg} ${c.border}`}>
      <div className={`font-mono text-2xl font-bold ${c.text}`}>{range}</div>
      <div className={`text-sm font-medium mt-1 ${c.text}`}>{label}</div>
      <p className="text-xs text-text-muted mt-1.5 leading-relaxed">{desc}</p>
    </div>
  )
}
