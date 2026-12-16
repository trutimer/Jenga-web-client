import { app, BrowserWindow, ipcMain, shell, Notification, nativeImage } from 'electron'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
// @ts-ignore
if (typeof globalThis.require === 'undefined') {
  // @ts-ignore
  globalThis.require = require
}

import * as db from './db'
import { startSyncEngine, setApiBaseUrl, processSyncQueue, broadcastSyncStatus, setSyncAuthToken, setSyncBranchId, setSyncStoreId, checkHealth, getApiBaseUrl, getIsOnline, getIsSyncing } from './syncEngine'
import { initUpdateManager, getUpdateStatus, restartAndInstall, broadcastStatus as broadcastUpdateStatus, checkForUpdates } from './updateManager'


const execAsync = promisify(exec)
const __dirname = dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = join(__dirname, '..')

if (process.platform === 'win32') {
  app.setAppUserModelId('tz.sintax.jenga-app')
}

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null = null

function createWindow() {
  win = new BrowserWindow({
    icon: join(process.env.VITE_PUBLIC || '', 'logo.png'),
    width: 1280,
    height: 850,
    webPreferences: {
      preload: join(__dirname, 'preload.mjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true
    },
  })

  win.on('focus', () => {
    win?.flashFrame(false)
  })

  // Intercept child window creation and route external URLs to the default system browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:') || url.startsWith('http:')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  // Prevent top-level navigation away from the bundled application
  win.webContents.on('will-navigate', (event, navigationUrl) => {
    if (VITE_DEV_SERVER_URL && navigationUrl.startsWith(VITE_DEV_SERVER_URL)) {
      return
    }
    const currentUrl = win?.webContents.getURL() || ''
    if (navigationUrl !== currentUrl && !navigationUrl.startsWith('file://')) {
      event.preventDefault()
      if (navigationUrl.startsWith('https:') || navigationUrl.startsWith('http:')) {
        shell.openExternal(navigationUrl)
      }
    }
  })

  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date()).toLocaleString())
    if (win) {
      broadcastSyncStatus([win])
      broadcastUpdateStatus([win])
    }
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(join(RENDERER_DIST, 'index.html'))
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  // Initialize Database
  try {
    db.getDB()
  } catch (err) {
    console.error('Failed to initialize SQLite database:', err)
  }

  // Start Sync Engine Worker
  startSyncEngine(() => (win ? [win] : []))

  // Initialize Desktop Auto-Updater (checks every 30m)
  initUpdateManager(() => (win ? [win] : []), getApiBaseUrl)

  // Fingerprint Handler
  ipcMain.handle('get-fingerprint', async () => {
    try {
      let fingerprint = ''
      if (process.platform === 'win32') {
        const [uuid, bios, tpm] = await Promise.all([
          execAsync('wmic csproduct get uuid').catch(() => ({ stdout: '' })),
          execAsync('wmic bios get serialnumber').catch(() => ({ stdout: '' })),
          execAsync('powershell -Command "Get-TpmEndorsementKeyInfo -ErrorAction SilentlyContinue | Select-Object -ExpandProperty PublicKeyHash"').catch(() => ({ stdout: '' }))
        ])
        
        fingerprint = [
          uuid.stdout.split('\n')[1]?.trim(),
          bios.stdout.split('\n')[1]?.trim(),
          tpm.stdout.trim()
        ].filter(Boolean).join('-')
      }
      return fingerprint || 'UNKNOWN-DEVICE'
    } catch (e) {
      console.error('Failed to get fingerprint', e)
      return 'UNKNOWN-DEVICE'
    }
  })

  // ------------ Offline DB & Sync IPC Handlers ------------ //

  ipcMain.handle('db:save-products', (_, { branchId, products, clearExisting }) => {
    if (!branchId) return { success: false }
    const syncedAt = db.saveBranchProducts(branchId, products, clearExisting !== false)
    return { success: true, syncedAt }
  })

  ipcMain.handle('db:get-products', (_, { branchId }) => {
    if (!branchId) return []
    return db.getBranchProducts(branchId)
  })

  ipcMain.handle('db:get-products-meta', (_, { branchId }) => {
    if (!branchId) return { lastSyncedAt: null, count: 0 }
    return db.getBranchProductsMeta(branchId)
  })

  ipcMain.handle('db:get-paginated-products', (_, { branchId, page, size, search }) => {
    if (!branchId) return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 50, first: true, last: true, empty: true }
    return db.getPaginatedBranchProducts(branchId, page, size, search)
  })


  ipcMain.handle('db:update-stock', (_, { branchId, productId, qtyDelta }) => {
    if (!branchId || !productId) return
    db.updateLocalProductStock(branchId, productId, qtyDelta)
    return { success: true }
  })

  ipcMain.handle('db:save-customers', (_, { branchId, customers }) => {
    if (!branchId) return
    db.saveBranchCustomers(branchId, customers)
    return { success: true }
  })

  ipcMain.handle('db:get-customers', (_, { branchId }) => {
    if (!branchId) return []
    return db.getBranchCustomers(branchId)
  })

  ipcMain.handle('db:cache-auth', (_, { user, token, branchId, passwordHash, passwordSalt }) => {
    const effectiveBranchId = branchId || user?.branchId || user?.storeBranchId || ''
    if (!user) return
    db.cacheUserAuth(user, token, effectiveBranchId, passwordHash, passwordSalt)
    if (token) setSyncAuthToken(token)
    return { success: true }
  })

  ipcMain.handle('db:get-cached-auth', (_, { identifier, branchId }) => {
    if (!identifier) return null
    return db.getCachedUserAuth(identifier, branchId)
  })

  ipcMain.handle('db:save-shift', (_, { shift }) => {
    if (!shift) return
    db.saveActiveShift(shift)
    return { success: true }
  })

  ipcMain.handle('db:clear-active-shifts', (_, { branchId, cashierId }) => {
    if (!branchId && !cashierId) return
    db.clearActiveShifts(branchId, cashierId)
    return { success: true }
  })

  ipcMain.handle('db:get-active-shift', (_, { branchId, cashierId }) => {
    if (!branchId && !cashierId) return null
    return db.getActiveShift(branchId, cashierId)
  })


  ipcMain.handle('db:record-money-movement', (_, { movement }) => {
    if (!movement) return
    db.recordMoneyMovement(movement)
    return { success: true }
  })

  ipcMain.handle('db:enqueue-outbox', (_, { item }) => {
    if (!item || !item.branch_id) return null
    const result = db.enqueueOutboxItem(item)
    if (win) broadcastSyncStatus([win], item.branch_id)
    return result
  })

  ipcMain.handle('sync:get-status', (_, { branchId } = {}) => {
    const effectiveBranchId = branchId || undefined
    if (effectiveBranchId) setSyncBranchId(effectiveBranchId)
    const stats = db.getOutboxStats(effectiveBranchId)
    return {
      isOnline: getIsOnline(),
      isSyncing: getIsSyncing(),
      pendingCount: stats.pendingCount,
      totalCount: stats.totalCount
    }
  })

  ipcMain.handle('sync:trigger-now', (_, { branchId } = {}) => {
    const effectiveBranchId = branchId || undefined
    if (effectiveBranchId) setSyncBranchId(effectiveBranchId)
    db.reconcileAndCleanOutbox(effectiveBranchId)
    if (win) {
      broadcastSyncStatus([win], effectiveBranchId)
      processSyncQueue(() => (win ? [win] : []))
    }
    return { success: true }
  })

  ipcMain.handle('sync:clean-stuck-items', (_, { branchId } = {}) => {
    const result = db.reconcileAndCleanOutbox(branchId)
    if (win) broadcastSyncStatus([win], branchId)
    return result
  })

  ipcMain.handle('sync:set-config', (_, { apiBaseUrl, token, branchId, storeId }) => {
    if (apiBaseUrl) setApiBaseUrl(apiBaseUrl)
    if (token !== undefined) setSyncAuthToken(token)
    if (branchId !== undefined) setSyncBranchId(branchId)
    if (storeId !== undefined) setSyncStoreId(storeId)
    if (win && branchId !== undefined) broadcastSyncStatus([win], branchId || undefined)
    return { success: true }
  })

  // ------------ Device Lockout State IPC Handlers ------------ //

  ipcMain.handle('device:set-lock-state', (_, { locked, info }) => {
    return db.setDeviceLockState(Boolean(locked), info)
  })

  ipcMain.handle('device:get-lock-state', () => {
    return db.getDeviceLockState()
  })

  // ------------ Desktop Auto-Updater IPC Handlers ------------ //

  ipcMain.handle('updater:get-status', () => {
    return getUpdateStatus()
  })

  ipcMain.handle('updater:check-for-updates', async (_, payload?: any) => {
    return checkForUpdates(getApiBaseUrl(), () => (win ? [win] : []), payload)
  })

  ipcMain.handle('updater:restart-and-install', () => {
    return restartAndInstall()
  })

  // ------------ Desktop OS Notifications & Taskbar Badges ------------ //

  ipcMain.handle('notification:get-supported', () => {
    return { supported: Notification.isSupported() }
  })

  ipcMain.handle('notification:show', (_, { title, body, icon, actionUrl }) => {
    if (Notification.isSupported()) {
      const notif = new Notification({
        title: title || 'DukaPro Alert',
        body: body || '',
        icon: icon || join(process.env.VITE_PUBLIC || '', 'logo.png')
      })

      notif.on('click', () => {
        if (win && !win.isDestroyed()) {
          if (win.isMinimized()) win.restore()
          win.show()
          win.focus()
          if (actionUrl) {
            win.webContents.send('notification:navigate', actionUrl)
          }
        }
      })

      notif.show()

      if (win && !win.isDestroyed() && !win.isFocused()) {
        win.flashFrame(true)
      }

      return { success: true }
    }
    return { success: false, reason: 'unsupported' }
  })

  ipcMain.handle('badge:set-count', (_, { count, dataUrl }) => {
    const numericCount = typeof count === 'number' ? count : 0

    // 1. macOS Dock Badge
    if (process.platform === 'darwin') {
      if (app.dock) {
        app.dock.setBadge(numericCount > 0 ? (numericCount > 99 ? '99+' : `${numericCount}`) : '')
      }
    } else if (process.platform === 'win32') {
      // 2. Windows Taskbar Overlay Icon
      if (win && !win.isDestroyed()) {
        if (numericCount > 0 && dataUrl) {
          try {
            const img = nativeImage.createFromDataURL(dataUrl)
            if (!img.isEmpty()) {
              win.setOverlayIcon(img, `${numericCount} unread notifications`)
            } else {
              win.setOverlayIcon(null, '')
            }
          } catch (e) {
            console.warn('[Badge] Failed to set Windows overlay icon:', e)
          }
        } else {
          win.setOverlayIcon(null, '')
        }
      }
    }

    // 3. Linux Unity / macOS app-level badge count
    if (typeof app.setBadgeCount === 'function') {
      app.setBadgeCount(numericCount)
    }

    // 4. Flash frame if unread notifications exist and window is not focused
    if (numericCount > 0 && win && !win.isDestroyed() && !win.isFocused()) {
      win.flashFrame(true)
    }

    return { success: true }
  })

  createWindow()
})
