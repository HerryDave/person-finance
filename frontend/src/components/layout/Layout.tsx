import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, Wallet, Receipt, Tags, TrendingUp, Target, PieChart, Bell, BarChart2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LayoutProps {
  children: ReactNode
}

const navItems = [
  { path: '/', label: '首页', icon: Home },
  { path: '/accounts', label: '账户', icon: Wallet },
  { path: '/transactions', label: '记账', icon: Receipt },
  { path: '/categories', label: '分类', icon: Tags },
  { path: '/investments', label: '投资', icon: TrendingUp },
  { path: '/goals', label: '目标', icon: Target },
  { path: '/budgets', label: '预算', icon: PieChart },
  { path: '/reminders', label: '提醒', icon: Bell },
  { path: '/reports', label: '报表', icon: BarChart2 },
]

export function Layout({ children }: LayoutProps) {
  const location = useLocation()
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <h1 className="text-lg font-semibold text-gray-900">💰 PersonFinance</h1>
          </div>
        </div>
      </header>
      
      {/* 移动端底部导航 */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t md:hidden z-40">
        <div className="flex justify-around">
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={cn(
                "flex flex-col items-center py-2 px-3 text-xs",
                location.pathname === path
                  ? "text-blue-600"
                  : "text-gray-500"
              )}
            >
              <Icon className="w-5 h-5 mb-1" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
      
      {/* 桌面端侧边导航 */}
      <nav className="hidden md:block fixed left-0 top-14 bottom-0 w-48 bg-white border-r p-4">
        <div className="space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                location.pathname === path
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-100"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
      
      {/* 桌面端内容区域（偏移留出侧边栏） */}
      <div className="hidden md:block pl-52">
        <main className="max-w-6xl mx-auto px-4 py-6">
          {children}
        </main>
      </div>
      
      {/* 移动端内容区域（底部留出导航） */}
      <div className="md:hidden pb-16">
        <main className="max-w-6xl mx-auto px-4 py-6">
          {children}
        </main>
      </div>
    </div>
  )
}
