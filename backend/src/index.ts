import express from 'express'
import cors from 'cors'
import departmentsRouter from './routes/departments'
import employeesRouter from './routes/employees'
import tasksRouter from './routes/tasks'
import metricsRouter from './routes/metrics'
import periodsRouter from './routes/periods'
import metricDefinitionsRouter from './routes/metricDefinitions'
import dashboardRouter from './routes/dashboard'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

app.use('/api/departments', departmentsRouter)
app.use('/api/employees', employeesRouter)
app.use('/api', tasksRouter)
app.use('/api/metrics', metricsRouter)
app.use('/api/periods', periodsRouter)
app.use('/api/metric-definitions', metricDefinitionsRouter)
app.use('/api/dashboard', dashboardRouter)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})

export default app
