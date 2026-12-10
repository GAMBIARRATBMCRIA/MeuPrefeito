import { useEffect } from 'preact/hooks'
import { Redirect, Route, Router, Switch } from 'wouter-preact'
import { useHashLocation } from 'wouter-preact/use-hash-location'
import { AdminShell } from './components/AdminShell'
import { CitizenShell } from './components/CitizenShell'
import { ToastContainer } from './components/Toast'
import { NEW_REPORT_MESSAGE } from './lib/actions'
import { AdminPanel } from './pages/admin/AdminPanel'
import { Auth } from './pages/citizen/Auth'
import { Detail } from './pages/citizen/Detail'
import { Explore } from './pages/citizen/Explore'
import { Home } from './pages/citizen/Home'
import { My } from './pages/citizen/My'
import { NewReport } from './pages/citizen/NewReport'
import { Profile } from './pages/citizen/Profile'
import { loadCategories } from './store/categories'
import { refreshPending } from './store/pending'
import { isAdmin, requireLogin, session } from './store/session'

function RequireLogin() {
  useEffect(() => {
    requireLogin('/registrar', NEW_REPORT_MESSAGE)
  }, [])
  return null
}

function CitizenRoutes() {
  return (
    <CitizenShell>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/explorar" component={Explore} />
        <Route path="/registrar">{session.value ? <NewReport /> : <RequireLogin />}</Route>
        <Route path="/ocorrencia/:id">{(p: { id: string }) => <Detail key={p.id} id={p.id} />}</Route>
        <Route path="/minhas" component={My} />
        <Route path="/perfil" component={Profile} />
        <Route path="/entrar" component={Auth} />
        {/* /admin é tratado no Switch de cima; evita que o coringa abaixo redirecione antes */}
        <Route path="/admin">{null}</Route>
        <Route>
          <Redirect to="/" />
        </Route>
      </Switch>
    </CitizenShell>
  )
}

function AdminRoute() {
  if (!isAdmin.value) return <Redirect to="/" replace />
  return (
    <AdminShell>
      <AdminPanel />
    </AdminShell>
  )
}

export function App() {
  const token = session.value?.token
  useEffect(() => {
    loadCategories()
  }, [])
  useEffect(() => {
    refreshPending()
  }, [token])

  return (
    <Router hook={useHashLocation}>
      <Switch>
        <Route path="/admin" component={AdminRoute} />
        <Route>
          <CitizenRoutes />
        </Route>
      </Switch>
      <ToastContainer />
    </Router>
  )
}
