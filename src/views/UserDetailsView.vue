<template>
  <div class="flex flex-col gap-6 font-sans pb-14 animate-fade-in">
    <!-- Top Header & Action Toolbar -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div class="flex items-center gap-3.5 min-w-0">
        <button
          @click="router.push('/users')"
          class="w-10 h-10 bg-surface-container-low border border-outline-variant rounded-xl flex items-center justify-center text-on-surface-variant hover:text-primary hover:border-primary/40 hover:bg-surface transition-all cursor-pointer shadow-xs shrink-0"
          :title="$t('users.returnToUsers')"
        >
          <ArrowLeft class="w-5 h-5" />
        </button>
        <div class="min-w-0">
          <div class="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <button
              type="button"
              @click="router.push('/users')"
              class="hover:text-primary transition-colors cursor-pointer bg-transparent border-0 p-0 text-xs font-semibold text-on-surface-variant"
            >
              {{ $t('users.title') }}
            </button>
            <span class="opacity-40">/</span>
            <span class="text-on-surface truncate">{{ user?.fullName || $t('users.userDetailsTitle') }}</span>
          </div>
          <h1 class="text-2xl font-black text-on-surface tracking-tight truncate">
            {{ $t('users.userDetailsTitle') }}
          </h1>
        </div>
      </div>

      <!-- Contextual Quick Actions -->
      <div v-if="user" class="flex flex-wrap items-center gap-2.5 shrink-0">
        <button
          v-if="canManageSupervisorPin"
          type="button"
          @click="openPinModal"
          class="h-10 px-3.5 bg-surface border border-outline-variant hover:border-primary/40 hover:bg-surface-container-low text-on-surface rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <KeyRound class="w-4 h-4 text-primary" />
          <span>{{ user.hasSupervisorPin ? $t('users.updateSupervisorPin') : $t('users.setSupervisorPin') }}</span>
        </button>

        <button
          v-if="canEditUser"
          type="button"
          @click="openEditUserModal"
          class="h-10 px-4 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-opacity-95 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer shadow-sm shadow-primary/20 border-0"
        >
          <Pencil class="w-4 h-4" />
          <span>{{ $t('users.editUser') }}</span>
        </button>

        <button
          v-if="!isViewingSelf"
          type="button"
          @click="showToggleModal = true"
          class="h-10 px-3.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer border shadow-xs"
          :class="user.active
            ? 'bg-amber-500/10 text-amber-800 border-amber-500/30 hover:bg-amber-500/20'
            : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/20'"
        >
          <Power class="w-4 h-4" />
          <span>{{ user.active ? $t('users.deactivate') : $t('users.activate') }}</span>
        </button>

        <button
          v-if="!isViewingSelf"
          type="button"
          @click="showDeleteModal = true"
          class="w-10 h-10 bg-error/10 hover:bg-error/20 text-error border border-error/25 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs"
          :title="$t('users.deleteUserTitle')"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="isLoading && !user" class="space-y-6">
      <div class="h-44 rounded-3xl bg-surface-container-low border border-outline-variant/60 animate-pulse" />
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="n in 4" :key="n" class="h-24 rounded-2xl bg-surface-container-low border border-outline-variant/60 animate-pulse" />
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div class="xl:col-span-4 h-80 rounded-3xl bg-surface-container-low border border-outline-variant/60 animate-pulse" />
        <div class="xl:col-span-8 h-80 rounded-3xl bg-surface-container-low border border-outline-variant/60 animate-pulse" />
      </div>
    </div>

    <!-- Main User Details Content -->
    <template v-else-if="user">
      <!-- 1. Signature Hero Identity Banner -->
      <div class="relative bg-gradient-to-br from-surface-container-lowest via-surface-container-lowest to-primary-container/15 border border-outline-variant/80 rounded-3xl p-6 sm:p-7 shadow-sm overflow-hidden">
        <!-- Decorative Ambient Glows -->
        <div class="absolute -right-14 -top-14 w-56 h-56 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div class="absolute right-24 -bottom-16 w-40 h-40 bg-secondary/10 rounded-full blur-2xl pointer-events-none" />

        <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div class="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <!-- Gradient Initials Avatar with Live Status Indicator -->
            <div class="relative shrink-0">
              <div
                class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center font-black text-2xl sm:text-3xl tracking-wider uppercase shadow-lg border-2 border-white/30"
                :class="user.active
                  ? 'bg-gradient-to-tr from-primary to-primary-container text-white'
                  : 'bg-gradient-to-tr from-slate-500 to-slate-400 text-white opacity-85'"
              >
                {{ userInitials }}
              </div>
              <span
                class="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full border-3 border-surface shadow-sm"
                :class="user.active ? 'bg-emerald-500' : 'bg-error'"
                :title="user.active ? $t('common.active') : $t('users.blocked')"
              />
            </div>

            <!-- Name, Role & Badges -->
            <div class="space-y-2.5 min-w-0">
              <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 class="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
                  {{ user.fullName }}
                </h2>
                <span
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border"
                  :class="roleBadgeClass"
                >
                  {{ formatRoleLabel(user.role) }}
                </span>
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border"
                  :class="user.active
                    ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30'
                    : 'bg-error/12 text-error border-error/30'"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="user.active ? 'bg-emerald-500' : 'bg-error'" />
                  {{ user.active ? $t('common.active') : $t('users.blocked') }}
                </span>
              </div>

              <!-- Quick Contact & Assignment Pills -->
              <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
                <button
                  type="button"
                  @click="copyToClipboard(user.phone, 'phone')"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/60 text-xs font-semibold text-on-surface transition-colors cursor-pointer"
                  :title="user.phone"
                >
                  <Phone class="w-3.5 h-3.5 text-primary shrink-0" />
                  <span class="font-mono">{{ user.phone }}</span>
                  <Check v-if="copiedField === 'phone'" class="w-3 h-3 text-emerald-600" />
                </button>

                <button
                  v-if="user.email"
                  type="button"
                  @click="copyToClipboard(user.email, 'email')"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/60 text-xs font-semibold text-on-surface transition-colors cursor-pointer"
                >
                  <Mail class="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{{ user.email }}</span>
                  <Check v-if="copiedField === 'email'" class="w-3 h-3 text-emerald-600" />
                </button>

                <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs font-semibold text-on-surface">
                  <Building2 class="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{{ resolvedBranchDisplay }}</span>
                </div>

                <div
                  v-if="user.assignedLocationName"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs font-semibold text-on-surface"
                >
                  <MapPin class="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{{ user.assignedLocationName }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Side Security & ID Chips -->
          <div class="flex flex-row md:flex-col items-center md:items-end justify-center gap-2 shrink-0">
            <div class="flex flex-wrap items-center justify-center md:justify-end gap-2">
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border"
                :class="user.twoFactorEnabled
                  ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25'
                  : 'bg-surface-container-low text-on-surface-variant border-outline-variant/60'"
              >
                <ShieldCheck v-if="user.twoFactorEnabled" class="w-3.5 h-3.5" />
                <ShieldAlert v-else class="w-3.5 h-3.5 opacity-60" />
                <span>{{ user.twoFactorEnabled ? $t('users.twoFactorEnabledLabel') : $t('users.twoFactorOffLabel') }}</span>
              </span>

              <span
                v-if="user.role === 'MANAGER' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border"
                :class="user.hasSupervisorPin
                  ? 'bg-primary/10 text-primary border-primary/25'
                  : 'bg-amber-500/10 text-amber-800 border-amber-500/25'"
              >
                <KeyRound class="w-3.5 h-3.5" />
                <span>{{ user.hasSupervisorPin ? $t('users.pinConfigured') : $t('users.pinNotSet') }}</span>
              </span>
            </div>

            <button
              type="button"
              @click="copyToClipboard(user.id, 'id')"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-low/80 hover:bg-surface-container border border-outline-variant/50 text-[11px] font-mono text-on-surface-variant transition-colors cursor-pointer"
              :title="user.id"
            >
              <span class="opacity-70">ID:</span>
              <span class="font-semibold text-on-surface">{{ user.id.slice(0, 8) }}…</span>
              <Check v-if="copiedField === 'id'" class="w-3 h-3 text-emerald-600" />
              <Copy v-else class="w-3 h-3 opacity-60" />
            </button>
          </div>
        </div>
      </div>

      <!-- 2. Bento KPI Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Last Active -->
        <div class="bg-surface rounded-2xl border border-outline-variant/80 p-4 shadow-xs flex items-start justify-between gap-3">
          <div class="min-w-0">
            <span class="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              {{ $t('users.lastActive') }}
            </span>
            <p class="text-sm font-black text-on-surface mt-1 truncate">
              {{ user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : $t('users.neverLoggedIn') }}
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 truncate">
              {{ user.lastLoginAt ? formatDate(user.lastLoginAt) : '—' }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Activity class="w-5 h-5" />
          </div>
        </div>

        <!-- Member Since -->
        <div class="bg-surface rounded-2xl border border-outline-variant/80 p-4 shadow-xs flex items-start justify-between gap-3">
          <div class="min-w-0">
            <span class="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              {{ $t('users.memberSince') }}
            </span>
            <p class="text-sm font-black text-on-surface mt-1 truncate">
              {{ formatDate(user.createdAt, true) }}
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 truncate">
              {{ formatTenure(user.createdAt) }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0">
            <Calendar class="w-5 h-5" />
          </div>
        </div>

        <!-- Permissions Count -->
        <div class="bg-surface rounded-2xl border border-outline-variant/80 p-4 shadow-xs flex items-start justify-between gap-3">
          <div class="min-w-0">
            <span class="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              {{ $t('users.permissionsCount') }}
            </span>
            <p class="text-xl font-black font-mono text-primary mt-1">
              {{ userPermissions.length }}
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 truncate">
              {{ assignedCategories.length }} {{ assignedCategories.length === 1 ? 'category' : 'categories' }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center shrink-0">
            <Layers class="w-5 h-5" />
          </div>
        </div>

        <!-- Role-Contextual Card (Cashier Shifts Summary OR Security Posture) -->
        <div
          v-if="user.role === 'CASHIER'"
          class="bg-surface rounded-2xl border border-outline-variant/80 p-4 shadow-xs flex items-start justify-between gap-3"
        >
          <div class="min-w-0">
            <span class="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              {{ $t('users.shiftsCountLabel') }}
            </span>
            <div class="flex items-center gap-2 mt-1">
              <p class="text-xl font-black font-mono text-on-surface">
                {{ user.shifts?.length || 0 }}
              </p>
              <span
                v-if="hasOpenShift"
                class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/15 text-emerald-700 border border-emerald-500/30"
              >
                LIVE SHIFT
              </span>
            </div>
            <p class="text-[11px] text-on-surface-variant mt-0.5 truncate font-mono">
              {{ formatCurrency(recentShiftsSalesTotal) }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Clock class="w-5 h-5" />
          </div>
        </div>

        <div
          v-else
          class="bg-surface rounded-2xl border border-outline-variant/80 p-4 shadow-xs flex items-start justify-between gap-3"
        >
          <div class="min-w-0">
            <span class="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              {{ $t('users.securityOverview') }}
            </span>
            <p class="text-sm font-black mt-1 truncate" :class="user.twoFactorEnabled ? 'text-emerald-600' : 'text-amber-700'">
              {{ user.twoFactorEnabled ? 'Protected (2FA)' : 'Standard Auth' }}
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 truncate">
              {{ user.hasSupervisorPin ? $t('users.pinConfigured') : $t('users.pinNotSet') }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Shield class="w-5 h-5" />
          </div>
        </div>
      </div>

      <!-- 3. Main 12-Column Workspace -->
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <!-- Left Rail: Scope, Metadata & Governance -->
        <div class="xl:col-span-4 flex flex-col gap-6">
          <!-- Store & Branch Scope Card -->
          <div class="bg-surface rounded-3xl border border-outline-variant/80 p-6 shadow-xs space-y-5">
            <div class="flex items-center justify-between border-b border-outline-variant/50 pb-3.5">
              <h3 class="text-sm font-black uppercase tracking-wider text-on-surface flex items-center gap-2">
                <Store class="w-4 h-4 text-primary" />
                <span>{{ $t('users.branchAssignments') }}</span>
              </h3>
            </div>

            <div class="space-y-3.5">
              <div class="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 space-y-1">
                <span class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  {{ $t('users.tableBranch') }}
                </span>
                <div class="flex items-center gap-2 text-sm font-bold text-on-surface">
                  <Building2 class="w-4 h-4 text-primary shrink-0" />
                  <span>{{ resolvedBranchDisplay }}</span>
                </div>
              </div>

              <div
                v-if="user.branches && user.branches.length > 0"
                class="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 space-y-2"
              >
                <span class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Accessible Branches ({{ user.branches.length }})
                </span>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="b in user.branches"
                    :key="b.id"
                    class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary/10 text-primary border border-primary/20"
                  >
                    {{ b.name }}
                  </span>
                </div>
              </div>

              <div
                v-if="user.assignedLocationName"
                class="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 space-y-1"
              >
                <span class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  {{ $t('users.assignedLocation') }}
                </span>
                <div class="flex items-center gap-2 text-sm font-bold text-on-surface">
                  <MapPin class="w-4 h-4 text-primary shrink-0" />
                  <span>{{ user.assignedLocationName }}</span>
                </div>
              </div>

              <!-- Copyable Identifiers -->
              <div class="grid grid-cols-1 gap-2.5 pt-1">
                <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface-container-low/70 border border-outline-variant/50">
                  <div class="min-w-0">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">{{ $t('users.accountId') }}</div>
                    <div class="text-xs font-mono text-on-surface truncate">{{ user.id }}</div>
                  </div>
                  <button
                    type="button"
                    @click="copyToClipboard(user.id, 'account')"
                    class="p-1.5 rounded-lg hover:bg-surface text-on-surface-variant hover:text-primary transition-colors cursor-pointer shrink-0"
                    :title="$t('users.accountId')"
                  >
                    <Check v-if="copiedField === 'account'" class="w-3.5 h-3.5 text-emerald-600" />
                    <Copy v-else class="w-3.5 h-3.5" />
                  </button>
                </div>

                <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface-container-low/70 border border-outline-variant/50">
                  <div class="min-w-0">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">{{ $t('users.storeId') }}</div>
                    <div class="text-xs font-mono text-on-surface truncate">{{ user.storeId || 'N/A' }}</div>
                  </div>
                  <button
                    v-if="user.storeId"
                    type="button"
                    @click="copyToClipboard(user.storeId, 'store')"
                    class="p-1.5 rounded-lg hover:bg-surface text-on-surface-variant hover:text-primary transition-colors cursor-pointer shrink-0"
                    :title="$t('users.storeId')"
                  >
                    <Check v-if="copiedField === 'store'" class="w-3.5 h-3.5 text-emerald-600" />
                    <Copy v-else class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Security & Governance Card -->
          <div class="bg-surface rounded-3xl border border-outline-variant/80 p-6 shadow-xs space-y-4">
            <div class="flex items-center justify-between border-b border-outline-variant/50 pb-3.5">
              <h3 class="text-sm font-black uppercase tracking-wider text-on-surface flex items-center gap-2">
                <ShieldCheck class="w-4 h-4 text-primary" />
                <span>{{ $t('users.securityOverview') }}</span>
              </h3>
            </div>

            <div class="space-y-3">
              <!-- 2FA Status Row -->
              <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container-lowest border border-outline-variant/60">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div
                    class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    :class="user.twoFactorEnabled ? 'bg-emerald-500/12 text-emerald-600' : 'bg-surface-container-high text-on-surface-variant'"
                  >
                    <ShieldCheck v-if="user.twoFactorEnabled" class="w-4 h-4" />
                    <ShieldAlert v-else class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-on-surface">Google 2FA</div>
                    <div class="text-[11px] text-on-surface-variant truncate">
                      {{ user.twoFactorEnabled ? 'TOTP verification active' : 'Not configured' }}
                    </div>
                  </div>
                </div>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0"
                  :class="user.twoFactorEnabled ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30' : 'bg-surface-container text-on-surface-variant border-outline-variant'"
                >
                  {{ user.twoFactorEnabled ? 'ON' : 'OFF' }}
                </span>
              </div>

              <!-- Supervisor PIN Row (for Manager / Admin) -->
              <div
                v-if="user.role === 'MANAGER' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'"
                class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container-lowest border border-outline-variant/60"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <div
                    class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    :class="user.hasSupervisorPin ? 'bg-primary/12 text-primary' : 'bg-amber-500/12 text-amber-700'"
                  >
                    <KeyRound class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-on-surface">Supervisor PIN</div>
                    <div class="text-[11px] text-on-surface-variant truncate">
                      {{ user.hasSupervisorPin ? 'POS override authorization ready' : 'No override PIN set' }}
                    </div>
                  </div>
                </div>
                <button
                  v-if="canManageSupervisorPin"
                  type="button"
                  @click="openPinModal"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-colors cursor-pointer shrink-0"
                >
                  {{ user.hasSupervisorPin ? 'Update' : 'Set PIN' }}
                </button>
              </div>

              <!-- Account Status Row -->
              <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container-lowest border border-outline-variant/60">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div
                    class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    :class="user.active ? 'bg-emerald-500/12 text-emerald-600' : 'bg-error/12 text-error'"
                  >
                    <Power class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-on-surface">{{ $t('users.status') }}</div>
                    <div class="text-[11px] text-on-surface-variant truncate">
                      {{ user.active ? 'Terminal and system login enabled' : 'Account access currently blocked' }}
                    </div>
                  </div>
                </div>
                <button
                  v-if="!isViewingSelf"
                  type="button"
                  @click="showToggleModal = true"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer shrink-0"
                  :class="user.active
                    ? 'bg-amber-500/10 text-amber-800 border-amber-500/30 hover:bg-amber-500/20'
                    : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/20'"
                >
                  {{ user.active ? $t('users.deactivate') : $t('users.activate') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Main Area: Permissions & Shifts / Activity -->
        <div class="xl:col-span-8 flex flex-col gap-6">
          <!-- Permissions & System Access Card -->
          <div class="bg-surface rounded-3xl border border-outline-variant/80 p-6 shadow-xs space-y-5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <KeyRound class="w-4.5 h-4.5" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <h3 class="text-base font-black text-on-surface">
                      {{ $t('users.userPermissionsAccess') }}
                    </h3>
                    <span
                      v-if="userPermissions.length > 0"
                      class="px-2 py-0.5 rounded-full text-xs font-black font-mono bg-primary/12 text-primary border border-primary/20"
                    >
                      {{ userPermissions.length }}
                    </span>
                  </div>
                  <p class="text-xs text-on-surface-variant">
                    {{ formatRoleLabel(user.role) }} role privileges and explicit grants
                  </p>
                </div>
              </div>

              <button
                @click="openPermissionsModal"
                class="h-9 px-3.5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-opacity-95 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs self-start sm:self-auto"
              >
                <Plus class="w-4 h-4" />
                <span>{{ userPermissions.length > 0 ? $t('users.editPermissions') : $t('users.addPermission') }}</span>
              </button>
            </div>

            <!-- Filter Bar when permissions exist -->
            <div v-if="!isPermissionsLoading && assignedPermissionObjects.length > 0" class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div class="relative flex-1">
                <Search class="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  v-model="assignedFilterQuery"
                  type="text"
                  :placeholder="$t('users.filterAssignedPermissions')"
                  class="w-full h-9 pl-8.5 pr-3 text-xs bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div v-if="assignedCategories.length > 0" class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  v-for="cat in assignedCategories"
                  :key="cat"
                  type="button"
                  @click="assignedCategoryFilter = cat"
                  class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors border"
                  :class="assignedCategoryFilter === cat
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant/60 hover:bg-surface-container'"
                >
                  {{ formatCategoryLabel(cat) }}
                </button>
              </div>
            </div>

            <!-- Loading State -->
            <div v-if="isPermissionsLoading" class="py-10 flex justify-center">
              <div class="w-6 h-6 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>

            <!-- Grouped Visual Permissions Cards -->
            <div v-else-if="groupedAssignedPermissions.length > 0" class="space-y-4">
              <div
                v-for="group in groupedAssignedPermissions"
                :key="group.category"
                class="space-y-2"
              >
                <div class="flex items-center justify-between px-1">
                  <span class="text-[11px] font-black uppercase tracking-wider text-on-surface-variant font-mono">
                    {{ formatCategoryLabel(group.category) }}
                  </span>
                  <span class="text-[10px] font-mono font-bold text-on-surface-variant/70">
                    {{ group.permissions.length }}
                  </span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div
                    v-for="perm in group.permissions"
                    :key="perm.code"
                    class="group flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/70 hover:border-primary/40 hover:shadow-xs transition-all"
                  >
                    <div class="min-w-0 space-y-1">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-sm font-bold text-on-surface leading-tight">
                          {{ perm.name }}
                        </span>
                      </div>
                      <span class="inline-block font-mono text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                        {{ perm.code }}
                      </span>
                      <p v-if="perm.description" class="text-xs text-on-surface-variant leading-relaxed line-clamp-2 pt-0.5">
                        {{ perm.description }}
                      </p>
                    </div>

                    <div class="shrink-0">
                      <span
                        v-if="user.role === 'CASHIER' && perm.code === 'pos:checkout'"
                        class="inline-flex items-center gap-1 text-[10px] font-bold text-on-surface-variant bg-surface-container-high px-2 py-1 rounded-lg border border-outline-variant cursor-not-allowed"
                        :title="$t('users.roleDefaultTooltip')"
                      >
                        <Lock class="w-3 h-3 text-primary" />
                        <span>{{ $t('users.roleDefault') }}</span>
                      </span>
                      <button
                        v-else
                        type="button"
                        @click="promptRevokePermission(perm)"
                        :title="$t('users.revokePermission')"
                        class="p-1.5 text-on-surface-variant/70 hover:text-error hover:bg-error/10 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Filtered Empty State -->
            <div
              v-else-if="userPermissions.length > 0 && groupedAssignedPermissions.length === 0"
              class="py-8 px-4 text-center rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest"
            >
              <p class="text-sm font-semibold text-on-surface-variant">{{ $t('users.noPermissionsMatch') }}</p>
              <button
                type="button"
                @click="assignedFilterQuery = ''; assignedCategoryFilter = assignedCategories[0] ?? ''"
                class="mt-2 text-xs font-bold text-primary hover:underline cursor-pointer bg-transparent border-0"
              >
                Reset filter
              </button>
            </div>

            <!-- Empty Permissions State -->
            <div
              v-else
              class="py-10 px-6 text-center rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest"
            >
              <div class="w-12 h-12 rounded-2xl bg-surface-container-high flex items-center justify-center text-on-surface-variant mx-auto mb-3">
                <ShieldAlert class="w-6 h-6 opacity-60" />
              </div>
              <h4 class="text-sm font-bold text-on-surface">{{ $t('users.noPermissionsAssigned') }}</h4>
              <p class="text-xs text-on-surface-variant mt-1 mb-4 max-w-sm mx-auto">{{ $t('users.noPermissionsDesc') }}</p>
              <button
                @click="openPermissionsModal"
                class="px-4 py-2 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-opacity-95 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Plus class="w-4 h-4" />
                <span>{{ $t('users.addPermission') }}</span>
              </button>
            </div>
          </div>

          <!-- Shifts Log (Cashier) OR Account Lifecycle Card (Non-Cashier) -->
          <div class="bg-surface rounded-3xl border border-outline-variant/80 p-6 shadow-xs flex-1 flex flex-col gap-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                  <Clock v-if="user.role === 'CASHIER'" class="w-4.5 h-4.5" />
                  <History v-else class="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 class="text-base font-black text-on-surface">
                    {{ user.role === 'CASHIER' ? $t('users.recentShifts') : $t('users.recentActivity') }}
                  </h3>
                  <p class="text-xs text-on-surface-variant">
                    {{ user.role === 'CASHIER' ? 'Click any shift row to inspect sales, cash movements & reconciliation' : 'Account timeline and operational status' }}
                  </p>
                </div>
              </div>

              <button
                v-if="user.role === 'CASHIER'"
                @click="router.push(`/users/${user.id}/shifts`)"
                class="text-xs font-bold text-primary hover:bg-primary/15 transition-colors flex items-center gap-1.5 cursor-pointer bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/20 shrink-0"
              >
                <span>{{ $t('users.viewAllShifts') }}</span>
                <ExternalLink class="w-3.5 h-3.5" />
              </button>
            </div>

            <!-- Cashier Shifts List -->
            <div v-if="user.role === 'CASHIER'" class="flex-1 flex flex-col">
              <div v-if="user.shifts && user.shifts.length > 0" class="overflow-x-auto rounded-2xl border border-outline-variant/80 bg-surface-container-lowest">
                <table class="w-full text-left text-sm whitespace-nowrap">
                  <thead class="bg-surface-container-low text-[11px] uppercase text-on-surface-variant font-mono tracking-wider border-b border-outline-variant">
                    <tr>
                      <th class="px-4 py-3">{{ $t('cashierShifts.tableOpened') }}</th>
                      <th class="px-4 py-3">{{ $t('cashierShifts.tableStatus') }}</th>
                      <th class="px-4 py-3 text-right">{{ $t('cashierShifts.tableOpeningCash') }}</th>
                      <th class="px-4 py-3 text-right">{{ $t('cashierShifts.tableTotalSales') }}</th>
                      <th class="px-4 py-3 text-right">{{ $t('cashierShifts.tableDiscrepancy') }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-outline-variant/60">
                    <tr
                      v-for="shift in user.shifts.slice(0, 5)"
                      :key="shift.id"
                      @click="router.push(`/shifts/${shift.id}`)"
                      class="hover:bg-primary/5 transition-colors cursor-pointer group"
                      :title="$t('cashierShifts.viewShiftDetailsTooltip')"
                    >
                      <td class="px-4 py-3 font-mono text-xs text-on-surface group-hover:text-primary transition-colors font-semibold">
                        {{ formatDate(shift.openedAt) }}
                      </td>
                      <td class="px-4 py-3">
                        <span
                          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border"
                          :class="shift.status === 'OPEN'
                            ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30'
                            : 'bg-surface-container-high text-on-surface-variant border-outline-variant'"
                        >
                          <span v-if="shift.status === 'OPEN'" class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          {{ shift.status }}
                        </span>
                      </td>
                      <td class="px-4 py-3 text-right font-mono text-xs text-on-surface-variant">
                        {{ formatCurrency(shift.openingCash) }}
                      </td>
                      <td class="px-4 py-3 text-right font-mono text-xs font-bold text-primary">
                        {{ formatCurrency(shift.totalSales) }}
                      </td>
                      <td class="px-4 py-3 text-right font-mono text-xs font-bold">
                        <span
                          v-if="shift.discrepancy != null"
                          :class="shift.discrepancy === 0 ? 'text-emerald-600' : shift.discrepancy < 0 ? 'text-error' : 'text-amber-600'"
                        >
                          {{ formatCurrency(shift.discrepancy) }}
                        </span>
                        <span v-else class="text-on-surface-variant/40">-</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else class="flex-1 flex flex-col items-center justify-center p-8 text-center bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant">
                <Clock class="w-8 h-8 text-on-surface-variant/30 mb-2" />
                <p class="text-sm text-on-surface-variant font-medium">{{ $t('users.noShiftsRecorded') }}</p>
              </div>
            </div>

            <!-- Non-Cashier Account Timeline -->
            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/70 flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-sky-500/12 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Calendar class="w-4 h-4" />
                </div>
                <div>
                  <div class="text-xs font-bold text-on-surface">{{ $t('users.createdAt') }}</div>
                  <div class="text-xs text-on-surface-variant mt-0.5">{{ formatDate(user.createdAt) }}</div>
                </div>
              </div>

              <div class="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/70 flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Activity class="w-4 h-4" />
                </div>
                <div>
                  <div class="text-xs font-bold text-on-surface">{{ $t('users.lastLogin') }}</div>
                  <div class="text-xs text-on-surface-variant mt-0.5">
                    {{ user.lastLoginAt ? formatDate(user.lastLoginAt) : $t('users.neverLoggedIn') }}
                  </div>
                </div>
              </div>

              <div class="sm:col-span-2 p-4 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant flex items-center gap-3">
                <History class="w-5 h-5 text-on-surface-variant/50 shrink-0" />
                <p class="text-xs text-on-surface-variant">{{ $t('users.activityLogsUnavailable') }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Not Found / Error State -->
    <div v-else class="py-14 flex flex-col items-center justify-center text-center bg-surface rounded-3xl border border-outline-variant shadow-xs">
      <div class="w-16 h-16 rounded-2xl bg-error/10 flex items-center justify-center text-error mb-4">
        <UserIcon class="w-8 h-8" />
      </div>
      <h3 class="text-lg font-bold text-on-surface">{{ $t('users.userNotFound') }}</h3>
      <p class="text-sm text-on-surface-variant mt-2 max-w-sm">{{ $t('users.userNotFoundDesc') }}</p>
      <button
        @click="router.push('/users')"
        class="mt-6 px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-sm hover:bg-opacity-95 transition-colors cursor-pointer"
      >
        {{ $t('users.returnToUsers') }}
      </button>
    </div>

    <!-- Modal: Confirm Revoke Permission -->
    <Modal
      v-if="user && permissionToRevoke"
      :isOpen="showRevokeModal"
      :title="$t('users.revokePermission')"
      subtitle="Confirm permission removal"
      :onClose="() => { showRevokeModal = false; permissionToRevoke = null; }"
      maxWidth="max-w-md"
    >
      <div class="flex flex-col gap-4">
        <div class="flex items-start gap-3 p-4 bg-error/10 text-error rounded-xl border border-error/20">
          <AlertTriangle class="w-5 h-5 shrink-0 mt-0.5" />
          <div class="text-xs space-y-1">
            <p class="font-bold text-sm">{{ $t('users.revokePermissionPrompt', { code: permissionToRevoke.code, name: user.fullName }) }}</p>
            <p class="text-on-surface-variant">
              You are about to remove <strong>{{ permissionToRevoke.name }}</strong> (<code class="font-mono text-primary font-bold">{{ permissionToRevoke.code }}</code>) from <strong>{{ user.fullName }}</strong>.
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/60">
          <button
            @click="showRevokeModal = false; permissionToRevoke = null;"
            class="px-4 py-2 bg-surface-container-high text-on-surface rounded-xl font-bold text-xs hover:bg-surface-container transition-colors cursor-pointer"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            @click="confirmRevokePermission"
            :disabled="isRevoking"
            class="px-4 py-2 bg-error text-on-error rounded-xl font-bold text-xs hover:bg-opacity-95 transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50 shadow-xs"
          >
            <div v-if="isRevoking" class="w-3.5 h-3.5 border-2 border-on-error border-t-transparent rounded-full animate-spin"></div>
            <span>{{ $t('users.confirmRevoke') }}</span>
          </button>
        </div>
      </div>
    </Modal>

    <!-- Modal: Assign Permissions -->
    <Modal
      v-if="user"
      :isOpen="showPermissionsModal"
      :title="`Assign Permissions - ${user.fullName}`"
      subtitle="Select system permissions to grant access to this user"
      :onClose="() => showPermissionsModal = false"
      maxWidth="max-w-3xl"
    >
      <div class="flex flex-col gap-4 max-h-[75vh]">
        <div class="relative">
          <Search class="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            v-model="permissionSearchQuery"
            type="text"
            :placeholder="$t('users.searchPermissionsPlaceholder')"
            class="w-full pl-9 pr-4 py-2.5 text-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div class="flex items-center gap-2 overflow-x-auto pb-1 border-b border-outline-variant/60">
          <button
            v-for="cat in availableCategories"
            :key="cat"
            @click="activeCategoryTab = cat"
            class="px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            :class="activeCategoryTab === cat ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high'"
          >
            {{ cat === 'ALL' ? 'ALL' : formatCategoryLabel(cat) }}
          </button>
        </div>

        <div class="overflow-y-auto pr-1 flex-1 space-y-6 max-h-[380px]">
          <div v-if="groupedFilteredCatalog.length === 0" class="py-12 text-center text-on-surface-variant text-sm">
            {{ $t('users.noPermissionsMatch') }}
          </div>

          <div
            v-for="group in groupedFilteredCatalog"
            :key="group.category"
            class="flex flex-col gap-2"
          >
            <div class="flex items-center justify-between bg-surface-container-low px-3 py-2 rounded-lg border border-outline-variant/60">
              <span class="text-xs font-black uppercase tracking-wider text-on-surface font-mono">
                {{ formatCategoryLabel(group.category) }} ({{ group.permissions.length }})
              </span>
              <div class="flex items-center gap-3 text-xs">
                <button
                  @click="toggleGroupPermissions(group.permissions, true)"
                  class="text-primary font-bold hover:underline cursor-pointer"
                >
                  {{ $t('users.selectAll') }}
                </button>
                <span class="text-outline-variant">|</span>
                <button
                  @click="toggleGroupPermissions(group.permissions, false)"
                  class="text-on-surface-variant font-medium hover:underline cursor-pointer"
                >
                  {{ $t('users.deselectAll') }}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label
                v-for="perm in group.permissions"
                :key="perm.code"
                class="flex items-start gap-3 p-3 rounded-xl border transition-colors"
                :class="[
                  user.role === 'CASHIER' && perm.code === 'pos:checkout' ? 'opacity-75 bg-surface-container/50 border-outline-variant/60 cursor-not-allowed' : 'cursor-pointer hover:border-outline-variant',
                  selectedCodes.has(perm.code) ? 'border-primary bg-primary-container/10' : 'border-outline-variant/60 bg-surface-container-lowest'
                ]"
              >
                <input
                  type="checkbox"
                  :checked="selectedCodes.has(perm.code) || (user.role === 'CASHIER' && perm.code === 'pos:checkout')"
                  :disabled="user.role === 'CASHIER' && perm.code === 'pos:checkout'"
                  @change="togglePermissionCode(perm.code)"
                  class="mt-0.5 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary accent-primary cursor-pointer disabled:cursor-not-allowed"
                />
                <div class="flex flex-col gap-0.5 min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-bold text-on-surface truncate">{{ perm.name }}</span>
                    <span v-if="user.role === 'CASHIER' && perm.code === 'pos:checkout'" class="text-[10px] font-bold text-primary bg-primary-container/40 px-1.5 py-0.2 rounded border border-primary/20">{{ $t('users.roleDefault') }}</span>
                  </div>
                  <span class="font-mono text-[11px] text-primary font-semibold truncate">{{ perm.code }}</span>
                  <p v-if="perm.description" class="text-xs text-on-surface-variant/80 mt-1 line-clamp-2">
                    {{ perm.description }}
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between pt-4 border-t border-outline-variant mt-2">
          <span class="text-xs font-medium text-on-surface-variant">
            {{ $t('users.selectedCount', { count: selectedCodes.size }) }}
          </span>
          <div class="flex items-center gap-3">
            <button
              @click="showPermissionsModal = false"
              class="px-4 py-2 bg-surface-container-high text-on-surface rounded-xl font-bold text-xs hover:bg-surface-container transition-colors cursor-pointer"
            >
              {{ $t('common.cancel') }}
            </button>
            <button
              @click="savePermissions"
              :disabled="isSavingPermissions"
              class="px-5 py-2 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-opacity-95 transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50 shadow-xs"
            >
              <div v-if="isSavingPermissions" class="w-3.5 h-3.5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></div>
              <span>{{ $t('users.savePermissions') }}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>

    <!-- Modal: Set / Update Supervisor PIN -->
    <Modal
      v-if="user"
      :isOpen="showPinModal"
      :title="user.hasSupervisorPin ? $t('users.updateSupervisorPin') : $t('users.setSupervisorPin')"
      :subtitle="user.fullName"
      :onClose="() => showPinModal = false"
      maxWidth="max-w-sm"
    >
      <div class="flex flex-col gap-4">
        <p class="text-xs text-on-surface-variant leading-relaxed">
          {{ $t('users.supervisorPinHint') }}
        </p>
        <div class="space-y-1.5">
          <label class="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('users.supervisorPinLabel') }}
          </label>
          <input
            v-model="supervisorPinInput"
            type="password"
            inputmode="numeric"
            maxlength="6"
            :placeholder="$t('users.supervisorPinPlaceholder')"
            class="w-full h-11 px-4 rounded-xl bg-surface-container-lowest border border-outline-variant focus:border-primary outline-none text-center font-mono text-lg font-black tracking-[0.35em]"
          />
        </div>
        <div class="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            @click="showPinModal = false"
            class="flex-1 py-2.5 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-xl border border-outline-variant bg-transparent cursor-pointer"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="button"
            @click="saveSupervisorPin"
            :disabled="isSavingPin || !/^\d{4,6}$/.test(supervisorPinInput.trim())"
            class="flex-1 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs cursor-pointer border-0 disabled:opacity-50"
          >
            {{ isSavingPin ? $t('common.saving') || 'Saving...' : $t('common.save') || 'Save' }}
          </button>
        </div>
      </div>
    </Modal>

    <!-- Modal: Toggle Active Status -->
    <Modal
      v-if="user"
      :isOpen="showToggleModal"
      :title="user.active ? $t('users.deactivateUserTitle') : $t('users.activateUserTitle')"
      :onClose="() => showToggleModal = false"
      maxWidth="max-w-sm"
    >
      <div class="p-2 text-center text-sm text-on-surface-variant">
        {{ $t('users.toggleStatusPrompt', {
          action: user.active ? $t('users.deactivate') : $t('users.activate'),
          name: user.fullName
        }) }}
        <p v-if="user.active" class="mt-2 text-xs text-error">{{ $t('users.deactivateWarning') }}</p>
      </div>
      <template #footer>
        <button
          @click="showToggleModal = false"
          class="flex-1 py-2.5 text-sm font-bold text-on-surface-variant hover:bg-surface-container rounded-xl transition-all border border-outline-variant bg-transparent cursor-pointer"
        >
          {{ $t('common.cancel') }}
        </button>
        <button
          @click="handleToggleStatus"
          :disabled="isUpdatingAccount"
          class="flex-1 py-2.5 rounded-xl transition-all font-bold text-sm cursor-pointer border-0 shadow-sm text-white disabled:opacity-50"
          :class="user.active ? 'bg-warning' : 'bg-success'"
        >
          {{ user.active ? $t('users.deactivate') : $t('users.activate') }}
        </button>
      </template>
    </Modal>

    <!-- Modal: Delete User -->
    <Modal
      v-if="user"
      :isOpen="showDeleteModal"
      :title="$t('users.deleteUserTitle')"
      :onClose="() => showDeleteModal = false"
      maxWidth="max-w-sm"
    >
      <div class="p-2 text-center text-sm text-on-surface-variant">
        {{ $t('users.deleteUserPrompt', { name: user.fullName }) }}
        <p class="mt-2 text-xs text-error">{{ $t('users.deleteWarning') }}</p>
      </div>
      <template #footer>
        <button
          @click="showDeleteModal = false"
          class="flex-1 py-2.5 text-sm font-bold text-on-surface-variant hover:bg-surface-container rounded-xl transition-all border border-outline-variant bg-transparent cursor-pointer"
        >
          {{ $t('common.cancel') }}
        </button>
        <button
          @click="handleDeleteUser"
          :disabled="isUpdatingAccount"
          class="flex-1 py-2.5 bg-error hover:bg-opacity-95 text-white rounded-xl transition-all font-bold text-sm cursor-pointer border-0 shadow-sm disabled:opacity-50"
        >
          {{ $t('common.delete') }}
        </button>
      </template>
    </Modal>

    <!-- Modal: Edit User Profile -->
    <Modal
      v-if="user"
      :isOpen="showEditModal"
      :title="$t('users.editUserTitle')"
      :subtitle="$t('users.editUserSubtitle')"
      :onClose="() => showEditModal = false"
      maxWidth="max-w-lg"
    >
      <form @submit.prevent="saveEditUser" class="flex flex-col gap-4">
        <div class="flex items-start gap-2.5 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs text-on-surface-variant leading-relaxed">
          <Lock class="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>{{ $t('users.editUserProfileOnlyNotice') }}</span>
        </div>

        <!-- Read-only Role & Branch Scope Badges -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60">
            <div class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1">
              <Shield class="w-3 h-3 text-primary" />
              <span>{{ $t('users.role') }}</span>
            </div>
            <div class="text-xs font-black text-on-surface mt-0.5">{{ formatRoleLabel(user.role) }}</div>
          </div>
          <div class="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60">
            <div class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1">
              <Building2 class="w-3 h-3 text-primary" />
              <span>{{ $t('users.tableBranch') }}</span>
            </div>
            <div class="text-xs font-black text-on-surface mt-0.5 truncate">{{ resolvedBranchDisplay }}</div>
          </div>
        </div>

        <div
          v-if="editUserGeneralError"
          class="flex items-start gap-2 p-3 rounded-xl bg-error/10 border border-error/25 text-xs font-semibold text-error"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <span>{{ editUserGeneralError }}</span>
        </div>

        <!-- Editable Field: Full Name -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('users.fullName') }} <span class="text-error">*</span>
          </label>
          <input
            v-model="editForm.fullName"
            @input="editUserErrors.fullName = undefined; editUserGeneralError = ''"
            type="text"
            maxlength="255"
            :placeholder="$t('users.fullNamePlaceholder')"
            class="w-full h-11 px-4 bg-surface-container-lowest border rounded-xl text-sm text-on-surface focus:outline-none transition-all"
            :class="editUserErrors.fullName ? 'border-error focus:border-error focus:ring-1 focus:ring-error' : 'border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary'"
          />
          <p v-if="editUserErrors.fullName" class="text-xs font-semibold text-error flex items-center gap-1">
            <AlertCircle class="w-3.5 h-3.5 shrink-0" />
            <span>{{ editUserErrors.fullName }}</span>
          </p>
        </div>

        <!-- Editable Field: Phone -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('users.phone') }} <span class="text-error">*</span>
          </label>
          <input
            v-model="editForm.phone"
            @input="editUserErrors.phone = undefined; editUserGeneralError = ''"
            type="tel"
            maxlength="50"
            :placeholder="$t('users.phonePlaceholder')"
            class="w-full h-11 px-4 bg-surface-container-lowest border rounded-xl text-sm font-mono text-on-surface focus:outline-none transition-all"
            :class="editUserErrors.phone ? 'border-error focus:border-error focus:ring-1 focus:ring-error' : 'border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary'"
          />
          <p v-if="editUserErrors.phone" class="text-xs font-semibold text-error flex items-center gap-1">
            <AlertCircle class="w-3.5 h-3.5 shrink-0" />
            <span>{{ editUserErrors.phone }}</span>
          </p>
        </div>

        <!-- Editable Field: Email -->
        <div class="space-y-1.5">
          <label class="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            {{ $t('users.email') }}
            <span v-if="isEmailRequiredForTarget" class="text-error">*</span>
            <span v-else class="text-[10px] font-normal normal-case opacity-75">({{ $t('common.optional') || 'Optional' }})</span>
          </label>
          <input
            v-model="editForm.email"
            @input="editUserErrors.email = undefined; editUserGeneralError = ''"
            type="email"
            maxlength="255"
            placeholder="name@example.com"
            class="w-full h-11 px-4 bg-surface-container-lowest border rounded-xl text-sm text-on-surface focus:outline-none transition-all"
            :class="editUserErrors.email ? 'border-error focus:border-error focus:ring-1 focus:ring-error' : 'border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary'"
          />
          <p v-if="editUserErrors.email" class="text-xs font-semibold text-error flex items-center gap-1">
            <AlertCircle class="w-3.5 h-3.5 shrink-0" />
            <span>{{ editUserErrors.email }}</span>
          </p>
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-outline-variant/60">
          <button
            type="button"
            @click="showEditModal = false"
            class="px-4 py-2.5 bg-surface-container-high text-on-surface rounded-xl font-bold text-xs hover:bg-surface-container transition-colors cursor-pointer border-0"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="submit"
            :disabled="isSavingUser || !hasEditUserChanges || !editForm.fullName.trim() || !editForm.phone.trim()"
            class="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-opacity-95 transition-all cursor-pointer flex items-center gap-2 border-0 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div v-if="isSavingUser" class="w-3.5 h-3.5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></div>
            <span>{{ isSavingUser ? $t('users.savingChanges') : $t('users.saveChanges') }}</span>
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  User as UserIcon,
  Phone,
  Mail,
  Store,
  Building2,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Shield,
  History,
  Clock,
  Calendar,
  ExternalLink,
  KeyRound,
  Plus,
  Search,
  Trash2,
  AlertTriangle,
  AlertCircle,
  Lock,
  Copy,
  Check,
  Power,
  Activity,
  Layers,
  Pencil
} from 'lucide-vue-next';
import { useUserViewModel } from '../viewmodels/useUserViewModel';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import type { AppUser, Permission } from '../models/types';
import { formatCurrency } from '../models/mockData';
import Modal from '../components/common/Modal.vue';
import { useI18n } from '../i18n';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const appVm = useAppViewModel();
const {
  fetchUserById,
  fetchBranches,
  fetchUserPermissions,
  fetchPermissionsCatalog,
  updateUserPermissions,
  updateUser,
  blockUser,
  unblockUser,
  deleteUser,
  setSupervisorPin,
  branches,
  isLoading
} = useUserViewModel();

const user = ref<AppUser | null>(null);
const copiedField = ref<string | null>(null);

// Edit User Profile Modal State
const showEditModal = ref(false);
const isSavingUser = ref(false);
const editForm = ref({
  fullName: '',
  phone: '',
  email: ''
});
const editUserErrors = ref<{
  fullName?: string;
  phone?: string;
  email?: string;
}>({});
const editUserGeneralError = ref('');

// Permissions State
const userPermissions = ref<string[]>([]);
const catalog = ref<Permission[]>([]);
const isPermissionsLoading = ref(false);
const isSavingPermissions = ref(false);
const showPermissionsModal = ref(false);
const selectedCodes = ref<Set<string>>(new Set());
const permissionSearchQuery = ref('');
const activeCategoryTab = ref<string>('ALL');

// Assigned Permissions Filter State
const assignedFilterQuery = ref('');
const assignedCategoryFilter = ref<string>('');

// Revoke Confirmation State
const showRevokeModal = ref(false);
const permissionToRevoke = ref<Permission | null>(null);
const isRevoking = ref(false);

// Governance & PIN Modal State
const showToggleModal = ref(false);
const showDeleteModal = ref(false);
const isUpdatingAccount = ref(false);
const showPinModal = ref(false);
const supervisorPinInput = ref('');
const isSavingPin = ref(false);

const isViewingSelf = computed(() => Boolean(user.value && appVm.userId.value === user.value.id));

const canEditUser = computed(() => {
  if (!user.value) return false;
  const callerRole = appVm.userRole.value;
  const hasEditPerm = callerRole === 'ADMIN' || callerRole === 'SUPER_ADMIN' || appVm.hasPermission('users:edit');
  if (!hasEditPerm && !isViewingSelf.value) return false;
  const targetIsAdmin = user.value.role === 'ADMIN' || user.value.role === 'SUPER_ADMIN';
  if (callerRole !== 'SUPER_ADMIN' && targetIsAdmin && !isViewingSelf.value) {
    return false;
  }
  return true;
});

const isEmailRequiredForTarget = computed(() =>
  user.value?.role === 'ADMIN' || user.value?.role === 'MANAGER'
);

const hasEditUserChanges = computed(() => {
  if (!user.value) return false;
  return (
    editForm.value.fullName.trim() !== (user.value.fullName || '').trim() ||
    editForm.value.phone.trim() !== (user.value.phone || '').trim() ||
    editForm.value.email.trim() !== (user.value.email || '').trim()
  );
});

const canManageSupervisorPin = computed(() => {
  if (!user.value) return false;
  const targetIsSupervisor = user.value.role === 'MANAGER' || user.value.role === 'ADMIN' || user.value.role === 'SUPER_ADMIN';
  if (!targetIsSupervisor) return false;
  const callerRole = appVm.userRole.value;
  return callerRole === 'ADMIN' || callerRole === 'SUPER_ADMIN' || appVm.hasPermission('users:edit');
});

const userInitials = computed(() => {
  const name = user.value?.fullName?.trim();
  if (!name) return 'U';
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  if (parts.length <= 1) return first.slice(0, 2).toUpperCase() || 'U';
  return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase();
});

const resolvedBranchDisplay = computed(() => {
  if (!user.value) return '';
  if (user.value.branchName) return user.value.branchName;
  if (user.value.branchId) {
    const found = branches.value.find(b => b.id === user.value?.branchId);
    if (found) return found.name;
  }
  if (user.value.role === 'ADMIN' || user.value.role === 'SUPER_ADMIN') {
    return t('users.storeWideAdmin');
  }
  return t('users.noBranchAssigned');
});

const roleBadgeClass = computed(() => {
  switch (user.value?.role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return 'bg-indigo-500/12 text-indigo-700 border-indigo-500/30';
    case 'MANAGER':
      return 'bg-sky-500/12 text-sky-700 border-sky-500/30';
    case 'CASHIER':
    default:
      return 'bg-primary/12 text-primary border-primary/30';
  }
});

const hasOpenShift = computed(() =>
  Boolean(user.value?.shifts?.some(s => s.status === 'OPEN'))
);

const recentShiftsSalesTotal = computed(() =>
  (user.value?.shifts || []).slice(0, 5).reduce((sum, s) => sum + Number(s.totalSales || 0), 0)
);

const catalogMap = computed(() => {
  const map = new Map<string, Permission>();
  catalog.value.forEach(p => map.set(p.code, p));
  return map;
});

const assignedPermissionObjects = computed(() => {
  return userPermissions.value.map(code => {
    const existing = catalogMap.value.get(code);
    if (existing) return existing;

    const formattedName = code.split(/[_:]/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    const inferredCat = code.includes(':') ? (code.split(':')[0] ?? 'GENERAL').toUpperCase() : 'GENERAL';
    return {
      code,
      name: formattedName,
      category: inferredCat,
      description: ''
    } as Permission;
  });
});

const assignedCategories = computed(() => {
  const cats = new Set<string>();
  assignedPermissionObjects.value.forEach(p => {
    cats.add((p.category || 'GENERAL').toUpperCase());
  });
  return Array.from(cats);
});

watch(
  assignedCategories,
  (cats) => {
    if (cats.length === 0) {
      assignedCategoryFilter.value = '';
    } else if (!assignedCategoryFilter.value || !cats.includes(assignedCategoryFilter.value)) {
      assignedCategoryFilter.value = cats[0] ?? '';
    }
  },
  { immediate: true }
);

const groupedAssignedPermissions = computed(() => {
  const q = assignedFilterQuery.value.trim().toLowerCase();
  const catFilter = assignedCategoryFilter.value;

  const filtered = assignedPermissionObjects.value.filter(p => {
    const pCat = (p.category || 'GENERAL').toUpperCase();
    const matchesCat = !catFilter || pCat === catFilter;
    const matchesQuery = !q ||
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  const groupMap = new Map<string, Permission[]>();
  filtered.forEach(p => {
    const cat = (p.category || 'GENERAL').toUpperCase();
    if (!groupMap.has(cat)) groupMap.set(cat, []);
    groupMap.get(cat)!.push(p);
  });

  return Array.from(groupMap.entries()).map(([category, permissions]) => ({
    category,
    permissions
  }));
});

const formatCategoryLabel = (category?: string): string => {
  if (!category) return 'GENERAL';
  const upper = category.toUpperCase();
  if (upper === 'WAREHOUSES_LOGISTICS') return 'WAREHOUSES & LOGISTICS';
  return upper.replace(/_/g, ' ');
};

const formatRoleLabel = (role?: string): string => {
  if (!role) return 'USER';
  return role.replace(/_/g, ' ');
};

const availableCategories = computed(() => {
  const cats = new Set<string>();
  catalog.value.forEach(p => {
    if (p.category) cats.add(p.category.toUpperCase());
  });
  return ['ALL', ...Array.from(cats)];
});

const groupedFilteredCatalog = computed(() => {
  const query = permissionSearchQuery.value.trim().toLowerCase();
  const selectedCategory = activeCategoryTab.value;

  const filtered = catalog.value.filter(p => {
    const matchesCategory = selectedCategory === 'ALL' || (p.category && p.category.toUpperCase() === selectedCategory);
    const matchesSearch = !query ||
      p.code.toLowerCase().includes(query) ||
      p.name.toLowerCase().includes(query) ||
      (p.description && p.description.toLowerCase().includes(query));
    return matchesCategory && matchesSearch;
  });

  const groupMap = new Map<string, Permission[]>();
  filtered.forEach(p => {
    const cat = p.category ? p.category.toUpperCase() : 'GENERAL';
    if (!groupMap.has(cat)) groupMap.set(cat, []);
    groupMap.get(cat)!.push(p);
  });

  return Array.from(groupMap.entries()).map(([category, permissions]) => ({
    category,
    permissions
  }));
});

onMounted(async () => {
  const targetUserId = route.params.id as string;
  if (targetUserId) {
    const fetchedUser = await fetchUserById(targetUserId);
    if (fetchedUser) {
      user.value = fetchedUser;
      await Promise.all([
        branches.value.length === 0 ? fetchBranches() : Promise.resolve(),
        catalog.value.length === 0 ? fetchPermissionsCatalog().then(c => { catalog.value = c; }) : Promise.resolve(),
        loadUserPermissions(targetUserId)
      ]);
    }
  }
});

const loadUserPermissions = async (targetUserId: string) => {
  isPermissionsLoading.value = true;
  try {
    const perms = await fetchUserPermissions(targetUserId);
    userPermissions.value = perms;
  } finally {
    isPermissionsLoading.value = false;
  }
};

const openPermissionsModal = async () => {
  if (catalog.value.length === 0) {
    catalog.value = await fetchPermissionsCatalog();
  }
  const codesSet = new Set(userPermissions.value);
  if (user.value?.role === 'CASHIER') {
    codesSet.add('pos:checkout');
  }
  selectedCodes.value = codesSet;
  permissionSearchQuery.value = '';
  activeCategoryTab.value = 'ALL';
  showPermissionsModal.value = true;
};

const togglePermissionCode = (code: string) => {
  if (user.value?.role === 'CASHIER' && code === 'pos:checkout') return;

  const newSet = new Set(selectedCodes.value);
  if (newSet.has(code)) {
    newSet.delete(code);
  } else {
    newSet.add(code);
  }
  selectedCodes.value = newSet;
};

const toggleGroupPermissions = (permissions: Permission[], enable: boolean) => {
  const newSet = new Set(selectedCodes.value);
  permissions.forEach(p => {
    if (enable) {
      newSet.add(p.code);
    } else {
      if (user.value?.role === 'CASHIER' && p.code === 'pos:checkout') return;
      newSet.delete(p.code);
    }
  });
  selectedCodes.value = newSet;
};

const savePermissions = async () => {
  if (!user.value) return;
  isSavingPermissions.value = true;
  const newPermissions = Array.from(selectedCodes.value);
  const success = await updateUserPermissions(user.value.id, newPermissions);
  if (success) {
    userPermissions.value = newPermissions;
    showPermissionsModal.value = false;
  }
  isSavingPermissions.value = false;
};

const promptRevokePermission = (perm: Permission) => {
  if (user.value?.role === 'CASHIER' && perm.code === 'pos:checkout') return;
  permissionToRevoke.value = perm;
  showRevokeModal.value = true;
};

const confirmRevokePermission = async () => {
  if (!user.value || !permissionToRevoke.value) return;
  isRevoking.value = true;
  try {
    const codeToRevoke = permissionToRevoke.value.code;
    const updatedPermissions = userPermissions.value.filter(c => c !== codeToRevoke);
    const success = await updateUserPermissions(user.value.id, updatedPermissions);
    if (success) {
      userPermissions.value = updatedPermissions;
      showRevokeModal.value = false;
      permissionToRevoke.value = null;
    }
  } finally {
    isRevoking.value = false;
  }
};

const openPinModal = () => {
  supervisorPinInput.value = '';
  showPinModal.value = true;
};

const openEditUserModal = () => {
  if (!user.value) return;
  editForm.value = {
    fullName: user.value.fullName || '',
    phone: user.value.phone || '',
    email: user.value.email || ''
  };
  editUserErrors.value = {};
  editUserGeneralError.value = '';
  showEditModal.value = true;
};

const saveEditUser = async () => {
  if (!user.value) return;
  editUserErrors.value = {};
  editUserGeneralError.value = '';

  const trimmedName = editForm.value.fullName.trim();
  const trimmedPhone = editForm.value.phone.trim();
  const trimmedEmail = editForm.value.email.trim();

  let hasErr = false;
  if (!trimmedName) {
    editUserErrors.value.fullName = t('users.fullName') + ' is required';
    hasErr = true;
  }
  if (!trimmedPhone) {
    editUserErrors.value.phone = t('users.phone') + ' is required';
    hasErr = true;
  }
  if (isEmailRequiredForTarget.value && !trimmedEmail) {
    editUserErrors.value.email = t('users.emailRequiredForRole');
    hasErr = true;
  } else if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    editUserErrors.value.email = t('users.invalidEmailFormat');
    hasErr = true;
  }

  if (hasErr) return;

  isSavingUser.value = true;
  try {
    const fallbackStoreId = localStorage.getItem('storeId') || undefined;
    const updated = await updateUser(user.value.id, {
      storeId: user.value.storeId || (user.value.role !== 'SUPER_ADMIN' ? fallbackStoreId : undefined),
      branchId: user.value.branchId || undefined,
      assignedLocationId: user.value.assignedLocationId || undefined,
      fullName: trimmedName,
      phone: trimmedPhone,
      email: trimmedEmail || undefined,
      role: user.value.role
    });

    if (updated) {
      user.value = {
        ...user.value,
        ...updated,
        shifts: updated.shifts ?? user.value.shifts,
        branches: updated.branches ?? user.value.branches,
        stores: updated.stores ?? user.value.stores
      };
      if (updated.id === appVm.userId.value && updated.fullName) {
        localStorage.setItem('cashierName', updated.fullName);
      }
    }
    showEditModal.value = false;
  } catch (err: any) {
    const serverError = err?.message || 'Failed to update user details.';
    const lower = serverError.toLowerCase();
    if (lower.includes('phone')) {
      editUserErrors.value.phone = serverError;
    } else if (lower.includes('email')) {
      editUserErrors.value.email = serverError;
    } else if (lower.includes('full name') || lower.includes('name')) {
      editUserErrors.value.fullName = serverError;
    } else {
      editUserGeneralError.value = serverError;
    }
  } finally {
    isSavingUser.value = false;
  }
};

const saveSupervisorPin = async () => {
  if (!user.value) return;
  const pin = supervisorPinInput.value.trim();
  if (!/^\d{4,6}$/.test(pin)) return;
  isSavingPin.value = true;
  try {
    const ok = await setSupervisorPin(user.value.id, pin);
    if (ok) {
      user.value = { ...user.value, hasSupervisorPin: true };
      showPinModal.value = false;
      supervisorPinInput.value = '';
    }
  } finally {
    isSavingPin.value = false;
  }
};

const handleToggleStatus = async () => {
  if (!user.value) return;
  isUpdatingAccount.value = true;
  try {
    const ok = user.value.active
      ? await blockUser(user.value.id)
      : await unblockUser(user.value.id);
    if (ok) {
      user.value = { ...user.value, active: !user.value.active };
      showToggleModal.value = false;
    }
  } finally {
    isUpdatingAccount.value = false;
  }
};

const handleDeleteUser = async () => {
  if (!user.value) return;
  isUpdatingAccount.value = true;
  try {
    const ok = await deleteUser(user.value.id);
    if (ok) {
      showDeleteModal.value = false;
      router.push('/users');
    }
  } finally {
    isUpdatingAccount.value = false;
  }
};

const copyToClipboard = async (text: string, field: string) => {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    copiedField.value = field;
    setTimeout(() => {
      if (copiedField.value === field) copiedField.value = null;
    }, 1800);
  } catch {
    // ignore clipboard fallback
  }
};

const formatDate = (isoString: string, dateOnly = false) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-US', dateOnly
    ? { dateStyle: 'medium' }
    : { dateStyle: 'medium', timeStyle: 'short' }
  ).format(date);
};

const formatRelativeTime = (isoString: string) => {
  if (!isoString) return '';
  const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
};

const formatTenure = (isoString: string) => {
  if (!isoString) return '';
  const diffDays = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 86400000));
  if (diffDays < 1) return 'Joined today';
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? '' : 's'} ago`;
};
</script>
