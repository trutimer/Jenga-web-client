<template>
  <div class="w-full space-y-6 pb-24 animate-fade-up font-sans">
    <!-- ========================================================== -->
    <!-- HERO HEADER & STORE-WIDE TELEMETRY BAR                     -->
    <!-- ========================================================== -->
    <div class="relative overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 sm:p-6 shadow-sm">
      <!-- Ambient Decorative Glows -->
      <div class="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
      <div class="absolute -left-16 -bottom-16 w-48 h-48 rounded-full bg-secondary/10 blur-3xl pointer-events-none"></div>

      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex items-start sm:items-center gap-4">
          <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center shadow-lg shadow-primary/25 shrink-0">
            <MonitorSmartphone class="w-6 h-6 stroke-[2.2px]" />
          </div>
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-xl sm:text-2xl font-black text-on-surface tracking-tight">
                {{ $t('devices.title') }}
              </h1>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                <Building2 class="w-3 h-3" />
                <span>{{ $t('devices.allBranchesScope') }}</span>
              </span>
              <span
                class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border"
                :class="isWsConnected
                  ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant/60'"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="isWsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-outline'"></span>
                <span>{{ isWsConnected ? 'LIVE SYNC' : 'REST' }}</span>
              </span>
            </div>
            <p class="text-xs sm:text-sm text-on-surface-variant font-medium max-w-2xl">
              {{ $t('devices.subtitle') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5 self-start lg:self-center">
          <div class="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs font-semibold text-on-surface-variant">
            <Store class="w-4 h-4 text-primary shrink-0" />
            <span class="truncate max-w-[160px]">{{ storeDisplayName }}</span>
          </div>
          <button
            type="button"
            @click="openStoreAuditModal"
            class="h-10 px-3.5 rounded-xl border border-outline-variant/80 bg-surface-container-low text-on-surface font-bold text-xs hover:border-primary/50 hover:text-primary active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
          >
            <History class="w-4 h-4 text-primary" />
            <span>{{ $t('devices.auditLogsBtn') }}</span>
          </button>
          <button
            type="button"
            @click="fetchDevices(true)"
            :disabled="isLoading"
            class="h-10 px-4 rounded-xl bg-primary text-on-primary font-bold text-xs hover:bg-opacity-95 active:scale-[0.98] transition-all flex items-center gap-2 shadow-sm shadow-primary/20 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw class="w-4 h-4" :class="isLoading ? 'animate-spin' : ''" />
            <span>{{ $t('common.refresh') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- KPI TELEMETRY CARDS                                        -->
    <!-- ========================================================== -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <!-- Total Devices -->
      <div class="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden group hover:border-primary/50 transition-all">
        <div class="absolute -right-5 -top-5 w-16 h-16 bg-primary/10 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform"></div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('devices.kpiTotal') }}
          </span>
          <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Laptop class="w-4 h-4" />
          </div>
        </div>
        <div class="text-2xl font-black font-mono text-on-surface tracking-tight">{{ devices.length }}</div>
        <p class="text-[11px] text-outline mt-1 font-medium truncate">
          {{ $t('devices.acrossBranchesCount', { count: uniqueBranches.length || 1 }) }}
        </p>
      </div>

      <!-- Active Terminals -->
      <div class="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden group hover:border-emerald-500/50 transition-all">
        <div class="absolute -right-5 -top-5 w-16 h-16 bg-emerald-500/10 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform"></div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('devices.kpiActive') }}
          </span>
          <div class="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <ShieldCheck class="w-4 h-4" />
          </div>
        </div>
        <div class="text-2xl font-black font-mono text-emerald-600 tracking-tight">{{ activeDevicesCount }}</div>
        <p class="text-[11px] text-outline mt-1 font-medium truncate">
          {{ $t('devices.authorizedToOperate') }}
        </p>
      </div>

      <!-- Open Register Shifts -->
      <div class="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden group hover:border-amber-500/50 transition-all">
        <div class="absolute -right-5 -top-5 w-16 h-16 bg-amber-500/10 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform"></div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('devices.kpiOpenShifts') }}
          </span>
          <div class="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Clock class="w-4 h-4" />
          </div>
        </div>
        <div class="text-2xl font-black font-mono text-amber-600 tracking-tight">{{ openShiftDevicesCount }}</div>
        <p class="text-[11px] text-outline mt-1 font-medium truncate">
          {{ $t('devices.activeRegisterSessions') }}
        </p>
      </div>

      <!-- Locked / Deactivated -->
      <div class="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/60 shadow-sm relative overflow-hidden group hover:border-error/50 transition-all">
        <div class="absolute -right-5 -top-5 w-16 h-16 bg-error/10 rounded-full blur-xl pointer-events-none group-hover:scale-125 transition-transform"></div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('devices.kpiLocked') }}
          </span>
          <div class="w-8 h-8 rounded-lg bg-error/10 text-error flex items-center justify-center">
            <ShieldOff class="w-4 h-4" />
          </div>
        </div>
        <div class="text-2xl font-black font-mono text-error tracking-tight">{{ lockedDevicesCount }}</div>
        <p class="text-[11px] text-outline mt-1 font-medium truncate">
          {{ $t('devices.cashierAccessBlocked') }}
        </p>
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- SEARCH & FILTER TOOLBAR                                    -->
    <!-- ========================================================== -->
    <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 p-3.5 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
      <!-- Search -->
      <div class="relative flex-1 min-w-[220px]">
        <Search class="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="$t('devices.searchPlaceholder')"
          class="w-full h-10 pl-10 pr-4 bg-surface-container-low border border-outline-variant/70 rounded-xl text-xs sm:text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all font-medium placeholder:text-outline"
        />
      </div>

      <!-- Status Pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 no-scrollbar">
        <button
          v-for="tab in statusTabs"
          :key="tab.key"
          type="button"
          @click="statusFilter = tab.key"
          class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 border"
          :class="statusFilter === tab.key
            ? 'bg-primary text-on-primary border-primary shadow-xs'
            : 'bg-surface-container-low text-on-surface-variant border-outline-variant/50 hover:text-on-surface hover:bg-surface-container'"
        >
          <span>{{ tab.label }}</span>
          <span
            class="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black"
            :class="statusFilter === tab.key ? 'bg-white/20 text-white' : 'bg-surface-container-high text-on-surface-variant'"
          >
            {{ tab.count }}
          </span>
        </button>
      </div>

      <!-- Optional Branch Filter -->
      <div class="relative min-w-[190px]">
        <Building2 class="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <select
          v-model="branchFilter"
          class="w-full h-10 pl-10 pr-8 bg-surface-container-low border border-outline-variant/70 rounded-xl text-xs font-bold text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all appearance-none cursor-pointer"
        >
          <option value="ALL">{{ $t('devices.allBranchesOption') }}</option>
          <option v-for="b in uniqueBranches" :key="b.id" :value="b.id">
            {{ b.name }}
          </option>
        </select>
        <ChevronDown class="w-4 h-4 text-on-surface-variant absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- MAIN MASTER-DETAIL WORKSPACE                               -->
    <!-- ========================================================== -->
    <!-- Loading Skeleton -->
    <div v-if="isLoading && devices.length === 0" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <div
        v-for="n in 6"
        :key="n"
        class="h-52 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 animate-pulse flex flex-col justify-between"
      >
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-xl bg-surface-container-high"></div>
          <div class="space-y-2 flex-1">
            <div class="h-4 w-2/3 bg-surface-container-high rounded"></div>
            <div class="h-3 w-1/2 bg-surface-container-high rounded"></div>
          </div>
        </div>
        <div class="space-y-2">
          <div class="h-8 w-full bg-surface-container-high rounded-xl"></div>
          <div class="h-3 w-1/3 bg-surface-container-high rounded"></div>
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="loadError && devices.length === 0" class="bg-surface-container-lowest rounded-2xl border border-error/30 p-10 text-center flex flex-col items-center gap-4 shadow-sm">
      <div class="w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center">
        <AlertTriangle class="w-7 h-7" />
      </div>
      <div class="space-y-1 max-w-md">
        <h3 class="text-base font-black text-on-surface">{{ $t('devices.loadErrorTitle') }}</h3>
        <p class="text-xs text-on-surface-variant">{{ loadError }}</p>
      </div>
      <button
        type="button"
        @click="fetchDevices(true)"
        class="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-opacity-95 transition-all cursor-pointer flex items-center gap-2 shadow-sm"
      >
        <RefreshCw class="w-4 h-4" />
        <span>{{ $t('common.retry') }}</span>
      </button>
    </div>

    <!-- Empty State -->
    <div v-else-if="filteredDevices.length === 0" class="bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant p-12 text-center flex flex-col items-center gap-3">
      <div class="w-16 h-16 rounded-2xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-center text-outline">
        <MonitorSmartphone class="w-8 h-8" />
      </div>
      <h3 class="text-base font-black text-on-surface">{{ $t('devices.emptyTitle') }}</h3>
      <p class="text-xs text-on-surface-variant max-w-md">{{ $t('devices.emptyDesc') }}</p>
      <button
        v-if="searchQuery || statusFilter !== 'ALL' || branchFilter !== 'ALL'"
        type="button"
        @click="resetFilters"
        class="mt-2 px-4 py-2 rounded-xl bg-surface-container text-on-surface text-xs font-bold hover:bg-surface-container-high transition-colors cursor-pointer"
      >
        {{ $t('common.reset') }}
      </button>
    </div>

    <!-- Split Workspace: Device Grid + Sticky Inspector -->
    <div v-else class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <!-- Devices Grid -->
      <div :class="selectedDevice ? 'xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4' : 'xl:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'">
        <div
          v-for="dev in filteredDevices"
          :key="dev.id || dev.deviceId"
          @click="selectDevice(dev)"
          class="group relative bg-surface-container-lowest rounded-2xl border transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-lg hover:-translate-y-0.5"
          :class="[
            isSelected(dev)
              ? 'border-primary ring-2 ring-primary/25 shadow-md'
              : dev.isLocked
                ? 'border-error/35 hover:border-error/70'
                : dev.hasOpenShift
                  ? 'border-amber-400/60 hover:border-amber-500'
                  : 'border-outline-variant/70 hover:border-primary/60'
          ]"
        >
          <!-- Top Accent Gradient Strip -->
          <div
            class="h-1.5 w-full"
            :class="dev.isLocked
              ? 'bg-gradient-to-r from-error via-rose-500 to-orange-500'
              : dev.hasOpenShift
                ? 'bg-gradient-to-r from-amber-500 via-primary-container to-primary'
                : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-primary'"
          ></div>

          <div class="p-4 sm:p-5 flex-1 flex flex-col gap-4">
            <!-- Header Row -->
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-inner"
                  :class="dev.isLocked
                    ? 'bg-error/10 text-error'
                    : dev.hasOpenShift
                      ? 'bg-amber-500/12 text-amber-600'
                      : 'bg-primary/10 text-primary'"
                >
                  <component :is="getDeviceIcon(dev.deviceType)" class="w-5.5 h-5.5 stroke-[2px]" />
                </div>
                <div class="min-w-0">
                  <h3 class="text-sm font-black text-on-surface truncate group-hover:text-primary transition-colors">
                    {{ dev.deviceName || dev.deviceModel || 'POS Terminal' }}
                  </h3>
                  <p class="text-[11px] font-mono text-outline truncate mt-0.5">
                    {{ dev.osName || dev.deviceType }} {{ dev.osVersion || '' }}
                    <span v-if="dev.appVersion">• v{{ dev.appVersion }}</span>
                  </p>
                </div>
              </div>

              <!-- Status Pill -->
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-wider shrink-0 border"
                :class="dev.isLocked
                  ? 'bg-error/10 text-error border-error/25'
                  : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'"
              >
                <ShieldOff v-if="dev.isLocked" class="w-3 h-3" />
                <span v-else class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{{ dev.isLocked ? $t('devices.statusLocked') : $t('devices.statusActive') }}</span>
              </span>
            </div>

            <!-- Branch & Hardware ID Tags -->
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-container-low text-on-surface-variant border border-outline-variant/50">
                <Building2 class="w-3.5 h-3.5 text-primary shrink-0" />
                <span class="truncate max-w-[160px]">{{ dev.branchName || $t('devices.unassignedBranch') }}</span>
              </span>

              <span
                v-if="dev.hasOpenShift"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-black uppercase tracking-wider bg-amber-500/15 text-amber-800 dark:text-amber-400 border border-amber-500/30"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                <span>{{ $t('devices.openShiftBadge') }}</span>
              </span>
            </div>

            <!-- Active Cashier / Current Session Strip -->
            <div
              class="rounded-xl p-3 border text-xs flex items-center justify-between gap-2"
              :class="dev.isLocked
                ? 'bg-error/5 border-error/20'
                : dev.currentUserName || dev.openShift?.cashierName
                  ? 'bg-surface-container-low border-outline-variant/60'
                  : 'bg-surface-container-low/50 border-outline-variant/40'"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <div
                  class="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black shrink-0"
                  :class="dev.isLocked
                    ? 'bg-error/15 text-error'
                    : (dev.currentUserName || dev.openShift?.cashierName)
                      ? 'bg-primary text-white'
                      : 'bg-surface-container-high text-outline'"
                >
                  <Lock v-if="dev.isLocked" class="w-3.5 h-3.5" />
                  <span v-else>{{ getInitials(dev.currentUserName || dev.openShift?.cashierName || '') }}</span>
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-mono font-bold uppercase tracking-wider text-outline">
                    {{ dev.isLocked ? $t('devices.accessStatus') : $t('devices.currentCashier') }}
                  </p>
                  <p class="text-xs font-bold text-on-surface truncate">
                    <template v-if="dev.isLocked">
                      {{ $t('devices.lockedForAllCashiers') }}
                    </template>
                    <template v-else-if="dev.currentUserName || dev.openShift?.cashierName">
                      {{ dev.currentUserName || dev.openShift?.cashierName }}
                    </template>
                    <template v-else>
                      <span class="text-on-surface-variant font-medium">{{ $t('devices.noActiveCashier') }}</span>
                    </template>
                  </p>
                </div>
              </div>

              <ChevronRight class="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>

            <!-- Footer Metadata -->
            <div class="pt-2 border-t border-outline-variant/40 flex items-center justify-between text-[11px] text-outline font-mono">
              <span class="truncate max-w-[140px]" :title="dev.deviceFingerprint || dev.deviceId">
                ID: {{ shortenId(dev.deviceFingerprint || dev.deviceId) }}
              </span>
              <span class="flex items-center gap-1 shrink-0">
                <Clock class="w-3 h-3" />
                <span>{{ formatRelativeTime(dev.lastActiveAt || dev.registeredAt) }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- ========================================================== -->
      <!-- DESKTOP STICKY DEVICE INSPECTOR (XL+)                      -->
      <!-- ========================================================== -->
      <div
        v-if="selectedDevice"
        class="hidden xl:flex xl:col-span-5 flex-col bg-surface-container-lowest rounded-2xl border border-outline-variant/80 shadow-lg overflow-hidden sticky top-20 animate-fade-up"
      >
        <DeviceInspectorContent
          :device="selectedDevice"
          :cashiers="selectedDeviceCashiers"
          :auditLogs="selectedDeviceAuditLogs"
          :isLoadingDetails="isLoadingDetails"
          :isProcessingAction="isProcessingAction"
          :actionError="reactivateError"
          :canManage="canDeactivateDevices"
          @close="selectedDevice = null; reactivateError = null"
          @deactivate="openDeactivateModal(selectedDevice)"
          @reactivate="handleReactivateDevice(selectedDevice)"
          @refresh="selectDevice(selectedDevice)"
        />
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- MOBILE / TABLET DEVICE INSPECTOR DRAWER (< XL)             -->
    <!-- ========================================================== -->
    <div v-if="selectedDevice" class="xl:hidden fixed inset-0 z-40 flex justify-end font-sans">
      <div @click="selectedDevice = null; reactivateError = null" class="fixed inset-0 bg-black/55 backdrop-blur-xs"></div>
      <div class="relative z-10 w-full max-w-lg bg-surface-container-lowest h-full shadow-2xl border-l border-outline-variant overflow-y-auto flex flex-col animate-fade-up">
        <DeviceInspectorContent
          :device="selectedDevice"
          :cashiers="selectedDeviceCashiers"
          :auditLogs="selectedDeviceAuditLogs"
          :isLoadingDetails="isLoadingDetails"
          :isProcessingAction="isProcessingAction"
          :actionError="reactivateError"
          :canManage="canDeactivateDevices"
          @close="selectedDevice = null; reactivateError = null"
          @deactivate="openDeactivateModal(selectedDevice)"
          @reactivate="handleReactivateDevice(selectedDevice)"
          @refresh="selectDevice(selectedDevice)"
        />
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- DEACTIVATE DEVICE CONFIRMATION & OPEN-SHIFT WARNING MODAL  -->
    <!-- ========================================================== -->
    <Modal
      v-if="deviceToDeactivate"
      :isOpen="showDeactivateModal"
      :title="$t('devices.deactivateModalTitle')"
      :subtitle="$t('devices.deactivateModalSubtitle')"
      :onClose="closeDeactivateModal"
      maxWidth="max-w-lg"
    >
      <div class="flex flex-col gap-4">
        <!-- Target Device Summary Card -->
        <div class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/70 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center shrink-0">
              <component :is="getDeviceIcon(deviceToDeactivate.deviceType)" class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-black text-on-surface truncate">
                {{ deviceToDeactivate.deviceName || deviceToDeactivate.deviceModel || 'POS Terminal' }}
              </div>
              <div class="text-xs text-on-surface-variant truncate">
                {{ deviceToDeactivate.branchName || $t('devices.unassignedBranch') }} •
                <span class="font-mono">{{ shortenId(deviceToDeactivate.deviceFingerprint || deviceToDeactivate.deviceId) }}</span>
              </div>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-500/10 text-emerald-700 border border-emerald-500/25 shrink-0">
            {{ deviceToDeactivate.status }}
          </span>
        </div>

        <!-- OPEN SHIFT WARNING BANNER -->
        <div
          v-if="deviceToDeactivate.hasOpenShift"
          class="p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-rose-500/10 border-2 border-amber-500/50 space-y-3"
        >
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <AlertTriangle class="w-5 h-5" />
            </div>
            <div class="space-y-1">
              <h4 class="text-sm font-black text-amber-900 dark:text-amber-300">
                {{ $t('devices.openShiftWarningTitle') }}
              </h4>
              <p class="text-xs text-amber-900/85 dark:text-amber-200/90 leading-relaxed font-medium">
                {{ $t('devices.openShiftWarningDesc', {
                  cashier: activeOpenShiftCashierName
                }) }}
              </p>
            </div>
          </div>

          <div
            v-if="deviceToDeactivate.openShift"
            class="bg-surface-container-lowest/90 rounded-xl p-3 border border-amber-500/25 grid grid-cols-2 gap-2 text-xs"
          >
            <div>
              <span class="text-[10px] font-mono uppercase text-outline block">{{ $t('common.cashier') }}</span>
              <span class="font-bold text-on-surface">{{ deviceToDeactivate.openShift.cashierName }}</span>
            </div>
            <div>
              <span class="text-[10px] font-mono uppercase text-outline block">{{ $t('cashierShifts.openedAt') }}</span>
              <span class="font-mono font-semibold text-on-surface">{{ formatDateTime(deviceToDeactivate.openShift.openedAt) }}</span>
            </div>
          </div>

          <ul class="space-y-1.5 text-xs text-on-surface font-semibold pt-1">
            <li class="flex items-center gap-2">
              <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{{ $t('devices.warningBulletKeepShiftOpen') }}</span>
            </li>
            <li class="flex items-center gap-2">
              <Radio class="w-4 h-4 text-primary shrink-0" />
              <span>{{ $t('devices.warningBulletWebsocketLogout') }}</span>
            </li>
            <li class="flex items-center gap-2">
              <Lock class="w-4 h-4 text-error shrink-0" />
              <span>{{ $t('devices.warningBulletLockDevice') }}</span>
            </li>
          </ul>
        </div>

        <!-- Standard Confirmation Notice (When No Open Shift) -->
        <div
          v-else
          class="p-4 rounded-2xl bg-error/5 border border-error/25 flex items-start gap-3"
        >
          <ShieldOff class="w-5 h-5 text-error shrink-0 mt-0.5" />
          <div class="text-xs text-on-surface-variant leading-relaxed space-y-1">
            <p class="font-bold text-on-surface">{{ $t('devices.standardDeactivateTitle') }}</p>
            <p>{{ $t('devices.standardDeactivateDesc') }}</p>
          </div>
        </div>

        <!-- Reason Input + Quick Presets -->
        <div class="space-y-2">
          <label class="text-[11px] font-mono font-bold uppercase tracking-wider text-on-surface-variant block">
            {{ $t('devices.deactivationReasonLabel') }}
          </label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="preset in reasonPresets"
              :key="preset"
              type="button"
              @click="deactivationReason = preset"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer"
              :class="deactivationReason === preset
                ? 'bg-primary/10 text-primary border-primary/40'
                : 'bg-surface-container-low text-on-surface-variant border-outline-variant/50 hover:bg-surface-container'"
            >
              {{ preset }}
            </button>
          </div>
          <textarea
            v-model="deactivationReason"
            rows="2"
            :placeholder="$t('devices.deactivationReasonPlaceholder')"
            class="w-full p-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs sm:text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all resize-none"
          ></textarea>
        </div>
      </div>

      <template #footer>
        <div class="flex flex-col-reverse sm:flex-row gap-2.5 w-full">
          <button
            type="button"
            @click="closeDeactivateModal"
            :disabled="isProcessingAction"
            class="flex-1 py-2.5 px-4 rounded-xl border border-outline-variant bg-transparent hover:bg-surface-container text-xs font-bold text-on-surface-variant transition-all cursor-pointer"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="button"
            @click="confirmDeactivateDevice"
            :disabled="isProcessingAction"
            class="flex-1 py-2.5 px-4 rounded-xl bg-error text-white hover:bg-opacity-95 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-error/20 disabled:opacity-50"
          >
            <RotateCw v-if="isProcessingAction" class="w-4 h-4 animate-spin" />
            <ShieldOff v-else class="w-4 h-4" />
            <span>
              {{ deviceToDeactivate.hasOpenShift
                ? $t('devices.proceedDeactivateKeepShift')
                : $t('devices.confirmDeactivateBtn') }}
            </span>
          </button>
        </div>
      </template>
    </Modal>

    <!-- ========================================================== -->
    <!-- STORE-WIDE DEVICE AUDIT LOGS MODAL                         -->
    <!-- ========================================================== -->
    <Modal
      :isOpen="showStoreAuditModal"
      :onClose="closeStoreAuditModal"
      :title="$t('devices.auditModalTitle')"
      :subtitle="$t('devices.auditModalSubtitle')"
      maxWidth="max-w-3xl"
    >
      <div class="space-y-4">
        <!-- Toolbar: Search + Action Filters + Refresh -->
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div class="relative flex-1">
            <Search class="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="auditSearchQuery"
              type="text"
              :placeholder="$t('devices.auditSearchPlaceholder')"
              class="w-full h-9 pl-9 pr-3 bg-surface-container-low border border-outline-variant/70 rounded-xl text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
            />
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <button
              v-for="opt in auditActionFilterOptions"
              :key="opt.key"
              type="button"
              @click="auditActionFilter = opt.key"
              class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer"
              :class="auditActionFilter === opt.key
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface-variant border-outline-variant/60 hover:text-on-surface'"
            >
              {{ opt.label }}
            </button>
            <button
              type="button"
              @click="fetchStoreAuditLogs"
              :disabled="isLoadingStoreAudit"
              class="p-2 rounded-lg border border-outline-variant/60 bg-surface-container-low text-on-surface-variant hover:text-primary cursor-pointer"
              :title="$t('common.refresh')"
            >
              <RefreshCw class="w-3.5 h-3.5" :class="isLoadingStoreAudit ? 'animate-spin text-primary' : ''" />
            </button>
          </div>
        </div>

        <!-- Audit Timeline Content -->
        <div v-if="isLoadingStoreAudit && storeAuditLogs.length === 0" class="py-12 flex justify-center">
          <div class="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>

        <div
          v-else-if="filteredStoreAuditLogs.length === 0"
          class="p-10 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 text-center space-y-2"
        >
          <History class="w-8 h-8 text-outline/50 mx-auto" />
          <p class="text-sm font-bold text-on-surface">{{ $t('devices.noAuditLogsTitle') }}</p>
          <p class="text-xs text-on-surface-variant">{{ $t('devices.noStoreAuditLogsDesc') }}</p>
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="entry in filteredStoreAuditLogs"
            :key="entry.id"
            class="p-3.5 rounded-xl border bg-surface-container-low/50 border-outline-variant/60 flex items-start gap-3"
          >
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border"
              :class="entry.action === 'DEVICE_DEACTIVATED'
                ? 'bg-error/10 text-error border-error/25'
                : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25'"
            >
              <Lock v-if="entry.action === 'DEVICE_DEACTIVATED'" class="w-4 h-4" />
              <Unlock v-else class="w-4 h-4" />
            </div>

            <div class="flex-1 min-w-0 space-y-1">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase border"
                    :class="entry.action === 'DEVICE_DEACTIVATED'
                      ? 'bg-error/10 text-error border-error/25'
                      : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'"
                  >
                    {{ entry.action === 'DEVICE_DEACTIVATED' ? $t('devices.auditActionDeactivated') : $t('devices.auditActionReactivated') }}
                  </span>
                  <span class="text-xs font-black text-on-surface">{{ entry.deviceName || 'POS Terminal' }}</span>
                  <span
                    v-if="entry.branchName"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary/10 text-primary"
                  >
                    <Building2 class="w-3 h-3" />
                    <span>{{ entry.branchName }}</span>
                  </span>
                  <span
                    v-if="entry.openShiftKeptOpen && entry.action === 'DEVICE_DEACTIVATED'"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-800 border border-amber-500/30"
                  >
                    <Clock class="w-3 h-3" />
                    <span>{{ $t('devices.auditOpenShiftKeptNote') }}</span>
                  </span>
                </div>
                <span class="text-[10px] font-mono text-outline shrink-0">
                  {{ formatDateTime(entry.createdAt) }}
                </span>
              </div>

              <p v-if="entry.reason" class="text-xs text-on-surface-variant leading-relaxed">
                {{ entry.reason }}
              </p>

              <div class="flex flex-wrap items-center gap-3 text-[11px] text-outline font-medium">
                <span>
                  {{ $t('devices.auditPerformedBy') }}:
                  <strong class="text-on-surface">{{ entry.performedByName || 'System' }}</strong>
                  <span v-if="entry.performedByPhone" class="font-mono text-[10px]"> ({{ entry.performedByPhone }})</span>
                </span>
                <span v-if="entry.rawDeviceId" class="font-mono text-[10px]">
                  ID: {{ shortenId(entry.rawDeviceId) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <button
          type="button"
          @click="closeStoreAuditModal"
          class="py-2 px-5 rounded-xl bg-surface-container-high hover:bg-surface-container text-xs font-bold text-on-surface transition-all cursor-pointer"
        >
          {{ $t('common.close') }}
        </button>
      </template>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, defineComponent, h } from 'vue';
import {
  MonitorSmartphone,
  Monitor,
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  Building2,
  Store,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  ShieldOff,
  Clock,
  AlertTriangle,
  Lock,
  Unlock,
  Users,
  Radio,
  CheckCircle2,
  RotateCw,
  Copy,
  Check,
  X,
  Phone,
  LogIn,
  History
} from 'lucide-vue-next';
import Modal from '../components/common/Modal.vue';
import { deviceService } from '../services/deviceService';
import { websocketService } from '../services/websocketService';
import { showToast } from '../services/toastService';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import { t } from '../i18n';
import type { ManagedDevice, DeviceCashierUsage, DeviceAuditLog } from '../models/types';

const vm = useAppViewModel();
const isWsConnected = websocketService.isConnected;

const devices = ref<ManagedDevice[]>([]);
const isLoading = ref(false);
const loadError = ref('');

const searchQuery = ref('');
const statusFilter = ref<'ALL' | 'ACTIVE' | 'OPEN_SHIFT' | 'LOCKED'>('ALL');
const branchFilter = ref<string>('ALL');

const selectedDevice = ref<ManagedDevice | null>(null);
const selectedDeviceCashiers = ref<DeviceCashierUsage[]>([]);
const selectedDeviceAuditLogs = ref<DeviceAuditLog[]>([]);
const isLoadingDetails = ref(false);
const isProcessingAction = ref(false);
const reactivateError = ref<string | null>(null);

const showStoreAuditModal = ref(false);
const storeAuditLogs = ref<DeviceAuditLog[]>([]);
const isLoadingStoreAudit = ref(false);
const auditActionFilter = ref<'ALL' | 'DEVICE_DEACTIVATED' | 'DEVICE_REACTIVATED'>('ALL');
const auditSearchQuery = ref('');

const auditActionFilterOptions = computed(() => [
  { key: 'ALL' as const, label: t('devices.auditAllActions') },
  { key: 'DEVICE_DEACTIVATED' as const, label: t('devices.auditActionDeactivated') },
  { key: 'DEVICE_REACTIVATED' as const, label: t('devices.auditActionReactivated') }
]);

const filteredStoreAuditLogs = computed(() => {
  const q = auditSearchQuery.value.trim().toLowerCase();
  return storeAuditLogs.value.filter((entry) => {
    if (auditActionFilter.value !== 'ALL' && entry.action !== auditActionFilter.value) {
      return false;
    }
    if (!q) return true;
    return [
      entry.deviceName,
      entry.rawDeviceId,
      entry.branchName,
      entry.performedByName,
      entry.performedByPhone,
      entry.reason,
      entry.action
    ]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });
});

const fetchStoreAuditLogs = async () => {
  isLoadingStoreAudit.value = true;
  try {
    const storeId = vm.activeStoreId.value || localStorage.getItem('storeId') || undefined;
    storeAuditLogs.value = await deviceService.getStoreDeviceAuditLogs(75, storeId);
  } catch (err) {
    console.warn('[DevicesView] Failed to fetch store device audit logs:', err);
  } finally {
    isLoadingStoreAudit.value = false;
  }
};

const openStoreAuditModal = () => {
  showStoreAuditModal.value = true;
  fetchStoreAuditLogs();
};

const closeStoreAuditModal = () => {
  showStoreAuditModal.value = false;
};

const showDeactivateModal = ref(false);
const deviceToDeactivate = ref<ManagedDevice | null>(null);
const deactivationReason = ref('');

const reasonPresets = [
  'Shift handover & security check',
  'Unauthorized terminal access',
  'Hardware maintenance / replacement',
  'Lost or misplaced terminal'
];

const storeDisplayName = computed(() => {
  return (
    vm.activeStoreName.value ||
    vm.settings.value?.name ||
    localStorage.getItem('storeName') ||
    'Active Store'
  );
});

const canDeactivateDevices = computed(() => {
  const role = (vm.userRole.value || localStorage.getItem('cashierRole') || '').toUpperCase();
  return (
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    vm.hasPermission('devices:deactivate') ||
    vm.hasPermission('devices:manage') ||
    vm.hasPermission('devices:view') ||
    vm.hasPermission('device:manage') ||
    vm.hasPermission('device:view')
  );
});

const uniqueBranches = computed(() => {
  const map = new Map<string, string>();
  // Include store branches from settings/userStores if available
  const storeBranches = vm.settings.value?.branches || vm.userBranches.value || [];
  storeBranches.forEach((b) => {
    if (b?.id && b?.name) map.set(b.id, b.name);
  });
  devices.value.forEach((d) => {
    if (d.branchId && d.branchName) {
      map.set(d.branchId, d.branchName);
    }
  });
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
});

const activeDevicesCount = computed(() => devices.value.filter((d) => !d.isLocked).length);
const lockedDevicesCount = computed(() => devices.value.filter((d) => d.isLocked).length);
const openShiftDevicesCount = computed(() => devices.value.filter((d) => d.hasOpenShift).length);

const statusTabs = computed(() => [
  { key: 'ALL' as const, label: t('common.all'), count: devices.value.length },
  { key: 'ACTIVE' as const, label: t('devices.filterActive'), count: activeDevicesCount.value },
  { key: 'OPEN_SHIFT' as const, label: t('devices.filterOpenShift'), count: openShiftDevicesCount.value },
  { key: 'LOCKED' as const, label: t('devices.filterLocked'), count: lockedDevicesCount.value }
]);

const filteredDevices = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return devices.value.filter((d) => {
    if (statusFilter.value === 'ACTIVE' && d.isLocked) return false;
    if (statusFilter.value === 'LOCKED' && !d.isLocked) return false;
    if (statusFilter.value === 'OPEN_SHIFT' && !d.hasOpenShift) return false;
    if (branchFilter.value !== 'ALL' && d.branchId !== branchFilter.value) return false;

    if (q) {
      const hay = [
        d.deviceName,
        d.deviceModel,
        d.deviceId,
        d.deviceFingerprint,
        d.branchName,
        d.osName,
        d.currentUserName,
        d.openShift?.cashierName
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const activeOpenShiftCashierName = computed(() => {
  if (!deviceToDeactivate.value) return 'the active cashier';
  return (
    deviceToDeactivate.value.openShift?.cashierName ||
    deviceToDeactivate.value.currentUserName ||
    'the active cashier'
  );
});

const getDeviceIcon = (type?: string) => {
  const tUpper = String(type || '').toUpperCase();
  if (tUpper === 'MOBILE') return Smartphone;
  if (tUpper === 'TABLET') return Tablet;
  if (tUpper === 'WEB') return Globe;
  if (tUpper === 'LAPTOP') return Laptop;
  return Monitor;
};

const getInitials = (name: string): string => {
  const clean = name.trim();
  if (!clean) return 'POS';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
};

const shortenId = (id?: string | null): string => {
  if (!id) return 'N/A';
  if (id.length <= 16) return id;
  return `${id.slice(0, 8)}…${id.slice(-6)}`;
};

const formatRelativeTime = (iso?: string | null): string => {
  if (!iso) return 'Unknown';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
};

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return 'N/A';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
};

const isSelected = (dev: ManagedDevice): boolean => {
  if (!selectedDevice.value) return false;
  return Boolean(
    (dev.id && dev.id === selectedDevice.value.id) ||
    (dev.deviceId && dev.deviceId === selectedDevice.value.deviceId)
  );
};

const resetFilters = () => {
  searchQuery.value = '';
  statusFilter.value = 'ALL';
  branchFilter.value = 'ALL';
};

const fetchDevices = async (showSpinner = true) => {
  if (showSpinner) isLoading.value = true;
  loadError.value = '';
  try {
    const storeId = vm.activeStoreId.value || localStorage.getItem('storeId') || undefined;
    const list = await deviceService.getStoreDevices(storeId);
    devices.value = list;

    // Keep selectedDevice synchronized if open
    if (selectedDevice.value) {
      const updated = list.find(
        (d) =>
          (d.id && d.id === selectedDevice.value?.id) ||
          (d.deviceId && d.deviceId === selectedDevice.value?.deviceId)
      );
      if (updated) {
        selectedDevice.value = {
          ...selectedDevice.value,
          ...updated,
          cashiers: updated.cashiers || selectedDevice.value.cashiers
        };
      }
    }
  } catch (err: any) {
    console.error('[DevicesView] Failed to fetch store devices:', err);
    loadError.value = err?.message || 'Unable to load store devices.';
  } finally {
    isLoading.value = false;
  }
};

const selectDevice = async (dev: ManagedDevice) => {
  selectedDevice.value = dev;
  selectedDeviceCashiers.value = dev.cashiers || [];
  selectedDeviceAuditLogs.value = [];
  isLoadingDetails.value = true;
  reactivateError.value = null;

  const targetId = dev.id || dev.deviceId;
  try {
    const [detailsRes, cashiersRes, auditRes] = await Promise.allSettled([
      deviceService.getDeviceDetails(targetId),
      deviceService.getDeviceCashiers(targetId),
      deviceService.getDeviceAuditLogs(targetId, 50)
    ]);

    let mergedDevice = { ...dev };
    if (detailsRes.status === 'fulfilled' && detailsRes.value) {
      mergedDevice = { ...mergedDevice, ...detailsRes.value };
    }

    if (cashiersRes.status === 'fulfilled' && Array.isArray(cashiersRes.value)) {
      selectedDeviceCashiers.value = cashiersRes.value;
    } else if (mergedDevice.cashiers && mergedDevice.cashiers.length > 0) {
      selectedDeviceCashiers.value = mergedDevice.cashiers;
    }

    if (auditRes.status === 'fulfilled' && Array.isArray(auditRes.value)) {
      selectedDeviceAuditLogs.value = auditRes.value;
    }

    // Update hasOpenShift if any cashier record carries an open shift
    if (!mergedDevice.hasOpenShift && selectedDeviceCashiers.value.some((c) => c.hasOpenShift)) {
      mergedDevice.hasOpenShift = true;
      const openCashier = selectedDeviceCashiers.value.find((c) => c.hasOpenShift);
      if (openCashier?.openShift && !mergedDevice.openShift) {
        mergedDevice.openShift = openCashier.openShift;
      }
    }

    selectedDevice.value = mergedDevice;
  } finally {
    isLoadingDetails.value = false;
  }
};

const openDeactivateModal = (dev: ManagedDevice) => {
  deviceToDeactivate.value = dev;
  deactivationReason.value = '';
  showDeactivateModal.value = true;
};

const closeDeactivateModal = () => {
  if (isProcessingAction.value) return;
  showDeactivateModal.value = false;
  deviceToDeactivate.value = null;
  deactivationReason.value = '';
};

const confirmDeactivateDevice = async () => {
  if (!deviceToDeactivate.value || isProcessingAction.value) return;
  isProcessingAction.value = true;
  const target = deviceToDeactivate.value;
  const targetId = target.id || target.deviceId;

  try {
    const res = await deviceService.deactivateDevice(targetId, {
      reason: deactivationReason.value.trim() || undefined,
      keepShiftOpen: true,
      notifyViaWebsocket: true
    });

    const successMsg = target.hasOpenShift
      ? t('devices.deactivatedWithOpenShiftToast')
      : t('devices.deactivatedToast');
    showToast(res?.message || successMsg, 'success', 6000);

    showDeactivateModal.value = false;
    deviceToDeactivate.value = null;
    deactivationReason.value = '';

    await fetchDevices(false);
    if (selectedDevice.value && (selectedDevice.value.id === target.id || selectedDevice.value.deviceId === target.deviceId)) {
      await selectDevice(selectedDevice.value);
    }
  } catch (err: any) {
    showToast(err?.message || t('devices.deactivateErrorToast'), 'error');
  } finally {
    isProcessingAction.value = false;
  }
};

const handleReactivateDevice = async (dev: ManagedDevice) => {
  if (isProcessingAction.value) return;
  isProcessingAction.value = true;
  reactivateError.value = null;
  const targetId = dev.id || dev.deviceId;

  try {
    await deviceService.reactivateDevice(targetId);
    showToast(t('devices.reactivatedToast'), 'success');
    await fetchDevices(false);
    if (selectedDevice.value && (selectedDevice.value.id === dev.id || selectedDevice.value.deviceId === dev.deviceId)) {
      await selectDevice(selectedDevice.value);
    }
  } catch (err: any) {
    const errMsg = err?.message || t('devices.reactivateErrorToast');
    reactivateError.value = errMsg;
    showToast(errMsg, 'error');
  } finally {
    isProcessingAction.value = false;
  }
};

// Local inline subcomponent for shared Desktop Inspector + Mobile Drawer content
const DeviceInspectorContent = defineComponent({
  name: 'DeviceInspectorContent',
  props: {
    device: { type: Object as () => ManagedDevice, required: true },
    cashiers: { type: Array as () => DeviceCashierUsage[], required: true },
    auditLogs: { type: Array as () => DeviceAuditLog[], default: () => [] },
    isLoadingDetails: { type: Boolean, default: false },
    isProcessingAction: { type: Boolean, default: false },
    actionError: { type: String as () => string | null, default: null },
    canManage: { type: Boolean, default: true }
  },
  emits: ['close', 'deactivate', 'reactivate', 'refresh'],
  setup(props, { emit }) {
    const copiedId = ref(false);
    const activeTab = ref<'cashiers' | 'audit'>('cashiers');
    const copyDeviceId = () => {
      const idStr = props.device.deviceFingerprint || props.device.deviceId;
      if (!idStr) return;
      navigator.clipboard?.writeText(idStr).catch(() => {});
      copiedId.value = true;
      setTimeout(() => {
        copiedId.value = false;
      }, 2000);
    };

    return () => {
      const d = props.device;
      const IconComp = getDeviceIcon(d.deviceType);

      return h('div', { class: 'flex flex-col h-full' }, [
        // Top Header
        h(
          'div',
          {
            class:
              'p-5 border-b border-outline-variant/60 bg-gradient-to-br from-surface-container-low to-surface-container-lowest flex items-start justify-between gap-3'
          },
          [
            h('div', { class: 'flex items-center gap-3.5 min-w-0' }, [
              h(
                'div',
                {
                  class: [
                    'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm',
                    d.isLocked ? 'bg-error/15 text-error' : 'bg-primary/15 text-primary'
                  ]
                },
                [h(IconComp, { class: 'w-6 h-6 stroke-[2px]' })]
              ),
              h('div', { class: 'min-w-0' }, [
                h('div', { class: 'flex items-center gap-2 flex-wrap' }, [
                  h('h2', { class: 'text-base font-black text-on-surface truncate' }, d.deviceName || d.deviceModel || 'POS Terminal'),
                  h(
                    'span',
                    {
                      class: [
                        'px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase border',
                        d.isLocked
                          ? 'bg-error/10 text-error border-error/25'
                          : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                      ]
                    },
                    d.isLocked ? t('devices.statusLocked') : t('devices.statusActive')
                  )
                ]),
                h(
                  'p',
                  { class: 'text-xs text-on-surface-variant font-medium mt-0.5 truncate' },
                  `${d.branchName || t('devices.unassignedBranch')} • ${d.osName || d.deviceType} ${d.osVersion || ''}`
                )
              ])
            ]),
            h('div', { class: 'flex items-center gap-1 shrink-0' }, [
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => emit('refresh'),
                  title: t('common.refresh'),
                  class:
                    'p-2 rounded-xl text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer'
                },
                [h(RefreshCw, { class: ['w-4 h-4', props.isLoadingDetails ? 'animate-spin text-primary' : ''] })]
              ),
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => emit('close'),
                  title: t('common.close'),
                  class:
                    'p-2 rounded-xl text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors cursor-pointer'
                },
                [h(X, { class: 'w-4 h-4' })]
              )
            ])
          ]
        ),

        // Scrollable Body
        h('div', { class: 'p-5 space-y-5 overflow-y-auto flex-1' }, [
          // Hardware Metadata Grid
          h('div', { class: 'grid grid-cols-2 gap-2.5' }, [
            h('div', { class: 'p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 col-span-2 flex items-center justify-between gap-2' }, [
              h('div', { class: 'min-w-0' }, [
                h('span', { class: 'text-[10px] font-mono font-bold uppercase text-outline block' }, t('devices.hardwareIdLabel')),
                h('span', { class: 'text-xs font-mono font-bold text-on-surface truncate block' }, d.deviceFingerprint || d.deviceId)
              ]),
              h(
                'button',
                {
                  type: 'button',
                  onClick: copyDeviceId,
                  class: 'p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-primary transition-colors cursor-pointer shrink-0'
                },
                [h(copiedId.value ? Check : Copy, { class: ['w-4 h-4', copiedId.value ? 'text-emerald-600' : ''] })]
              )
            ]),
            h('div', { class: 'p-3 rounded-xl bg-surface-container-low border border-outline-variant/50' }, [
              h('span', { class: 'text-[10px] font-mono font-bold uppercase text-outline block' }, t('devices.platformVersion')),
              h('span', { class: 'text-xs font-bold text-on-surface mt-0.5 block truncate' }, `${d.deviceManufacturer || d.deviceType} • v${d.appVersion || '1.0'}`)
            ]),
            h('div', { class: 'p-3 rounded-xl bg-surface-container-low border border-outline-variant/50' }, [
              h('span', { class: 'text-[10px] font-mono font-bold uppercase text-outline block' }, t('devices.lastActiveLabel')),
              h('span', { class: 'text-xs font-bold text-on-surface mt-0.5 block truncate' }, formatRelativeTime(d.lastActiveAt || d.registeredAt))
            ])
          ]),

          // Locked Banner (if locked)
          d.isLocked
            ? h('div', { class: 'p-3.5 rounded-xl bg-error/10 border border-error/25 flex items-start gap-3' }, [
                h(ShieldOff, { class: 'w-5 h-5 text-error shrink-0 mt-0.5' }),
                h('div', { class: 'text-xs space-y-1 min-w-0' }, [
                  h('div', { class: 'font-black text-error' }, t('devices.deviceDeactivatedBannerTitle')),
                  h(
                    'p',
                    { class: 'text-on-surface-variant leading-relaxed' },
                    d.deactivationReason || t('devices.lockedForAllCashiers')
                  ),
                  d.deactivatedAt
                    ? h(
                        'div',
                        { class: 'text-[10px] font-mono text-outline' },
                        `${t('devices.deactivatedAtLabel')}: ${formatDateTime(d.deactivatedAt)}${d.deactivatedByName ? ` • ${d.deactivatedByName}` : ''}`
                      )
                    : null
                ])
              ])
            : null,

          // Open Shift Alert Card (if device has an open shift)
          d.hasOpenShift
            ? h('div', { class: 'p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/35 flex items-start gap-3' }, [
                h(Clock, { class: 'w-5 h-5 text-amber-600 shrink-0 mt-0.5' }),
                h('div', { class: 'text-xs space-y-1 min-w-0' }, [
                  h('div', { class: 'font-black text-amber-900 dark:text-amber-300' }, t('devices.openShiftActiveBanner')),
                  h(
                    'p',
                    { class: 'text-amber-900/80 dark:text-amber-200/85' },
                    `${d.openShift?.cashierName || d.currentUserName || 'Cashier'} • ${d.openShift?.openedAt ? formatDateTime(d.openShift.openedAt) : 'Shift currently open'}`
                  )
                ])
              ])
            : null,

          // Segmented Tabs: Cashiers vs Audit Logs
          h('div', { class: 'space-y-3' }, [
            h('div', { class: 'grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface-container-low border border-outline-variant/60' }, [
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => (activeTab.value = 'cashiers'),
                  class: [
                    'py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                    activeTab.value === 'cashiers'
                      ? 'bg-surface-container-lowest text-primary shadow-xs border border-outline-variant/40'
                      : 'text-on-surface-variant hover:text-on-surface'
                  ]
                },
                [
                  h(Users, { class: 'w-3.5 h-3.5' }),
                  h('span', t('devices.cashiersTab')),
                  h(
                    'span',
                    { class: 'px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-primary/10 text-primary' },
                    String(props.cashiers.length)
                  )
                ]
              ),
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => (activeTab.value = 'audit'),
                  class: [
                    'py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                    activeTab.value === 'audit'
                      ? 'bg-surface-container-lowest text-primary shadow-xs border border-outline-variant/40'
                      : 'text-on-surface-variant hover:text-on-surface'
                  ]
                },
                [
                  h(History, { class: 'w-3.5 h-3.5' }),
                  h('span', t('devices.auditTab')),
                  h(
                    'span',
                    { class: 'px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-primary/10 text-primary' },
                    String(props.auditLogs.length)
                  )
                ]
              )
            ]),

            activeTab.value === 'cashiers'
              ? props.isLoadingDetails && props.cashiers.length === 0
                ? h('div', { class: 'py-8 flex justify-center' }, [
                    h('div', { class: 'w-7 h-7 border-3 border-primary border-t-transparent rounded-full animate-spin' })
                  ])
                : props.cashiers.length === 0
                  ? h(
                      'div',
                      {
                        class:
                          'p-6 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 text-center space-y-1.5'
                      },
                      [
                        h(Users, { class: 'w-7 h-7 text-outline/50 mx-auto' }),
                        h('p', { class: 'text-xs font-bold text-on-surface' }, t('devices.noCashiersUsedTitle')),
                        h('p', { class: 'text-[11px] text-on-surface-variant' }, t('devices.noCashiersUsedDesc'))
                      ]
                    )
                  : h(
                      'div',
                      { class: 'space-y-2.5' },
                      props.cashiers.map((c) =>
                        h(
                          'div',
                          {
                            key: c.userId || c.cashierId || c.fullName,
                            class: [
                              'p-3 rounded-xl border transition-colors flex items-start justify-between gap-3',
                              c.isCurrentlyLoggedIn
                                ? 'bg-primary/5 border-primary/30'
                                : 'bg-surface-container-low/60 border-outline-variant/50'
                            ]
                          },
                          [
                            h('div', { class: 'flex items-start gap-2.5 min-w-0' }, [
                              h('div', { class: 'relative shrink-0' }, [
                                h(
                                  'div',
                                  {
                                    class:
                                      'w-9 h-9 rounded-full bg-primary-container/25 text-primary font-black text-xs flex items-center justify-center'
                                  },
                                  getInitials(c.fullName)
                                ),
                                c.isCurrentlyLoggedIn
                                  ? h('span', {
                                      class: 'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-surface'
                                    })
                                  : null
                              ]),
                              h('div', { class: 'min-w-0 space-y-0.5' }, [
                                h('div', { class: 'flex items-center gap-1.5 flex-wrap' }, [
                                  h('span', { class: 'text-xs font-bold text-on-surface truncate' }, c.fullName),
                                  c.isCurrentlyLoggedIn
                                    ? h(
                                        'span',
                                        {
                                          class:
                                            'px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase bg-emerald-500/15 text-emerald-700 border border-emerald-500/25'
                                        },
                                        t('devices.loggedInNow')
                                      )
                                    : null,
                                  c.hasOpenShift
                                    ? h(
                                        'span',
                                        {
                                          class:
                                            'px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-800 border border-amber-500/30'
                                        },
                                        t('devices.openShiftBadge')
                                      )
                                    : null
                                ]),
                                h('div', { class: 'flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-on-surface-variant' }, [
                                  c.phone
                                    ? h('span', { class: 'inline-flex items-center gap-1' }, [
                                        h(Phone, { class: 'w-3 h-3 text-outline' }),
                                        h('span', c.phone)
                                      ])
                                    : null,
                                  c.branchName
                                    ? h('span', { class: 'inline-flex items-center gap-1' }, [
                                        h(Building2, { class: 'w-3 h-3 text-outline' }),
                                        h('span', c.branchName)
                                      ])
                                    : null
                                ]),
                                h('div', { class: 'flex items-center gap-3 text-[10px] font-mono text-outline pt-0.5' }, [
                                  h('span', { class: 'inline-flex items-center gap-1' }, [
                                    h(LogIn, { class: 'w-3 h-3' }),
                                    h('span', `${t('devices.lastLoginLabel')}: ${formatDateTime(c.lastLoginAt || c.lastActiveAt)}`)
                                  ]),
                                  c.loginCount != null
                                    ? h('span', `${c.loginCount}×`)
                                    : null
                                ])
                              ])
                            ])
                          ]
                        )
                      )
                    )
              : props.isLoadingDetails && props.auditLogs.length === 0
                ? h('div', { class: 'py-8 flex justify-center' }, [
                    h('div', { class: 'w-7 h-7 border-3 border-primary border-t-transparent rounded-full animate-spin' })
                  ])
                : props.auditLogs.length === 0
                  ? h(
                      'div',
                      {
                        class:
                          'p-6 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 text-center space-y-1.5'
                      },
                      [
                        h(History, { class: 'w-7 h-7 text-outline/50 mx-auto' }),
                        h('p', { class: 'text-xs font-bold text-on-surface' }, t('devices.noAuditLogsTitle')),
                        h('p', { class: 'text-[11px] text-on-surface-variant' }, t('devices.noAuditLogsDesc'))
                      ]
                    )
                  : h(
                      'div',
                      { class: 'space-y-2.5' },
                      props.auditLogs.map((entry) => {
                        const isDeact = entry.action === 'DEVICE_DEACTIVATED';
                        return h(
                          'div',
                          {
                            key: entry.id,
                            class: 'p-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/60 flex items-start gap-2.5'
                          },
                          [
                            h(
                              'div',
                              {
                                class: [
                                  'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border mt-0.5',
                                  isDeact
                                    ? 'bg-error/10 text-error border-error/25'
                                    : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25'
                                ]
                              },
                              [h(isDeact ? Lock : Unlock, { class: 'w-3.5 h-3.5' })]
                            ),
                            h('div', { class: 'min-w-0 flex-1 space-y-1' }, [
                              h('div', { class: 'flex items-center justify-between gap-2 flex-wrap' }, [
                                h(
                                  'span',
                                  {
                                    class: [
                                      'px-2 py-0.5 rounded-full text-[9px] font-mono font-black uppercase border',
                                      isDeact
                                        ? 'bg-error/10 text-error border-error/25'
                                        : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                                    ]
                                  },
                                  isDeact ? t('devices.auditActionDeactivated') : t('devices.auditActionReactivated')
                                ),
                                h('span', { class: 'text-[10px] font-mono text-outline' }, formatDateTime(entry.createdAt))
                              ]),
                              entry.reason
                                ? h('p', { class: 'text-[11px] text-on-surface-variant leading-relaxed' }, entry.reason)
                                : null,
                              entry.openShiftKeptOpen && isDeact
                                ? h(
                                    'div',
                                    { class: 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/15 text-amber-800 border border-amber-500/30' },
                                    [h(Clock, { class: 'w-2.5 h-2.5' }), h('span', t('devices.auditOpenShiftKeptNote'))]
                                  )
                                : null,
                              h('div', { class: 'text-[10px] text-outline font-medium' }, [
                                h('span', `${t('devices.auditPerformedBy')}: `),
                                h('strong', { class: 'text-on-surface' }, entry.performedByName || 'System'),
                                entry.performedByPhone
                                  ? h('span', { class: 'font-mono' }, ` (${entry.performedByPhone})`)
                                  : null
                              ])
                            ])
                          ]
                        );
                      })
                    )
          ])
        ]),

        // Sticky Footer Actions
        props.canManage
          ? h('div', { class: 'p-4 border-t border-outline-variant/60 bg-surface-container-low space-y-2.5' }, [
              props.actionError
                ? h(
                    'div',
                    {
                      class:
                        'p-3 rounded-xl bg-error/10 border border-error/25 text-error text-xs font-semibold flex items-start gap-2.5'
                    },
                    [
                      h(AlertTriangle, { class: 'w-4 h-4 shrink-0 mt-0.5' }),
                      h('span', { class: 'leading-relaxed' }, props.actionError)
                    ]
                  )
                : null,
              h('div', { class: 'flex items-center gap-3' }, [
                !d.isLocked
                  ? h(
                      'button',
                      {
                        type: 'button',
                        disabled: props.isProcessingAction,
                        onClick: () => emit('deactivate'),
                        class:
                          'w-full py-3 px-4 rounded-xl bg-error text-white font-bold text-xs hover:bg-opacity-95 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-error/20 disabled:opacity-50'
                      },
                      [h(ShieldOff, { class: 'w-4 h-4' }), h('span', t('devices.deactivateDeviceBtn'))]
                    )
                  : h(
                      'button',
                      {
                        type: 'button',
                        disabled: props.isProcessingAction,
                        onClick: () => emit('reactivate'),
                        class:
                          'w-full py-3 px-4 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-50'
                      },
                      [
                        h(props.isProcessingAction ? RotateCw : Unlock, {
                          class: ['w-4 h-4', props.isProcessingAction ? 'animate-spin' : '']
                        }),
                        h('span', t('devices.reactivateDeviceBtn'))
                      ]
                    )
              ])
            ])
          : null
      ]);
    };
  }
});

let unsubStoreDevices: (() => void) | null = null;

const setupStoreDeviceWebSocket = () => {
  if (unsubStoreDevices) {
    unsubStoreDevices();
    unsubStoreDevices = null;
  }
  const storeId = vm.activeStoreId.value || localStorage.getItem('storeId');
  if (!storeId || storeId === 'null' || storeId === 'undefined') return;

  websocketService.connect();
  unsubStoreDevices = websocketService.onStoreDeviceEvents(storeId, () => {
    fetchDevices(false);
    if (showStoreAuditModal.value) {
      fetchStoreAuditLogs();
    }
  });
};

onMounted(() => {
  fetchDevices(true);
  setupStoreDeviceWebSocket();
});

watch(
  () => vm.activeStoreId.value,
  () => {
    selectedDevice.value = null;
    fetchDevices(true);
    setupStoreDeviceWebSocket();
  }
);

onUnmounted(() => {
  if (unsubStoreDevices) {
    unsubStoreDevices();
    unsubStoreDevices = null;
  }
});
</script>
