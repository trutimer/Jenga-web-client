<template>
  <div class="max-w-7xl mx-auto space-y-6 pb-20 animate-fade-up font-sans select-none">
    
    <!-- Header section -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
      <div>
        <h2 class="text-3xl font-black text-on-background tracking-tight">{{ $t('settings.title') }}</h2>
        <p class="text-sm font-semibold text-on-surface-variant mt-1">{{ $t('settings.subtitle') }}</p>
      </div>

      <!-- Quick Tour Button for Admin / Manager -->
      <button 
        v-if="isStoreAdminOrManager"
        @click="startTour('settings')"
        class="self-start sm:self-auto flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/30 bg-primary-container/20 hover:bg-primary-container/40 text-primary text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
        :title="$t('tour.takeTour')"
      >
        <Sparkles class="w-4 h-4 text-primary animate-pulse" />
        <span>{{ $t('tour.quickTour') }}</span>
      </button>
    </div>

    <div data-tour="settings-panel" class="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden flex flex-col w-full">
      <div class="flex flex-col gap-6 p-6">
        
        <!-- Header titles of section -->
        <div class="pb-4 border-b border-outline-variant/60">
          <h3 class="text-lg font-bold text-on-surface uppercase tracking-tight">
            <span v-if="activeSection === 'profile'">
              {{ profileTab === 'branch' ? ($t('settings.branchProfileTab') || 'Branch Profile') : ($t('settings.storeDetailsTab') || 'Store / Enterprise Details') }}
            </span>
            <span v-else-if="activeSection === 'maker-checker'">{{ $t('settings.makerCheckerConfig') }}</span>
            <span v-else-if="activeSection === 'discounts'">{{ $t('settings.branchDiscounts') || 'Branch Promotional Discounts' }}</span>
            <span v-else-if="activeSection === 'hardware'">{{ $t('settings.hardwareBarcode') }}</span>
            <span v-else-if="activeSection === 'account'">{{ $t('settings.accountProfile') }}</span>
            <span v-else-if="activeSection === 'updates'">{{ $t('settings.appUpdates') }}</span>
          </h3>
          <p class="text-xs text-on-surface-variant font-semibold mt-1">
            <span v-if="activeSection === 'profile'">
              {{ profileTab === 'branch' ? ($t('settings.branchConfigSubtitle') || 'Configure storefront address, contact details, and location coordinates for this branch.') : ($t('settings.storeDetailsBannerDesc') || 'Configure legal business name, tax identification, base currency, and timezones.') }}
            </span>
            <span v-else-if="activeSection === 'maker-checker'">{{ $t('settings.makerCheckerDesc') }}</span>
            <span v-else-if="activeSection === 'discounts'">Configure localized promotional discount campaigns and seasonal sales per branch.</span>
            <span v-else-if="activeSection === 'hardware'">{{ $t('settings.hardwareDesc') }}</span>
            <span v-else-if="activeSection === 'account'">{{ $t('settings.accountProfileDesc') }}</span>
            <span v-else-if="activeSection === 'updates'">{{ $t('settings.appUpdatesDesc') }}</span>
          </p>
        </div>

          <!-- SECTION 1: PROFILE SETUP -->
          <div v-if="activeSection === 'profile'" class="space-y-6">

            <!-- Sub-tab Navigation: Branch Profile (Selected Branch) vs Store / Enterprise Details -->
            <div class="flex items-center justify-between border-b border-outline-variant/60 pb-3 flex-wrap gap-3">
              <div class="flex items-center gap-2 p-1 bg-surface-container rounded-xl border border-outline-variant/40">
                <button
                  type="button"
                  @click="profileTab = 'branch'"
                  class="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0"
                  :class="profileTab === 'branch' 
                    ? 'bg-surface-container-lowest text-primary shadow-xs font-black' 
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50'"
                >
                  <Building2 class="w-4 h-4" />
                  <span>{{ $t('settings.branchProfileTab') || 'Branch Profile' }}</span>
                  <span v-if="activeBranchName" class="px-2 py-0.5 text-[10px] rounded-full bg-primary/10 text-primary font-mono font-bold">
                    {{ activeBranchName }}
                  </span>
                </button>

                <button
                  type="button"
                  @click="profileTab = 'store'"
                  class="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0"
                  :class="profileTab === 'store' 
                    ? 'bg-surface-container-lowest text-primary shadow-xs font-black' 
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50'"
                >
                  <Store class="w-4 h-4" />
                  <span>{{ $t('settings.storeDetailsTab') || 'Store / Enterprise Details' }}</span>
                </button>
              </div>

              <!-- Quick switch help / context -->
              <div class="text-xs text-on-surface-variant font-medium flex items-center gap-1.5">
                <template v-if="profileTab === 'branch'">
                  <span>{{ $t('settings.needStoreConfig') || 'Need company-wide TIN or currency settings?' }}</span>
                  <button 
                    type="button" 
                    @click="profileTab = 'store'"
                    class="text-primary hover:underline font-bold inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-xs"
                  >
                    {{ $t('settings.viewStoreDetails') || 'View Store Details' }} &rarr;
                  </button>
                </template>
                <template v-else>
                  <span>{{ $t('settings.backToBranchHelp') || 'Configuring parent organization.' }}</span>
                  <button 
                    type="button" 
                    @click="profileTab = 'branch'"
                    class="text-primary hover:underline font-bold inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-xs"
                  >
                    &larr; {{ $t('settings.viewBranchDetails') || 'Back to Branch Profile' }}
                  </button>
                </template>
              </div>
            </div>

            <!-- TAB 1: BRANCH PROFILE (SELECTED / ACTIVE BRANCH) -->
            <div v-if="profileTab === 'branch'" class="space-y-5">
              
              <!-- Branch Selection Bar & Status Card -->
              <div class="p-4 bg-surface-container-low border border-outline-variant/60 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="flex items-start md:items-center gap-3">
                  <div class="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Building2 class="w-5 h-5" />
                  </div>
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <h4 class="text-sm font-bold text-on-surface">
                        {{ branchName || $t('settings.unnamedBranch') || 'Selected Branch' }}
                      </h4>
                      <span 
                        class="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full uppercase"
                        :class="branchStatus === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'"
                      >
                        {{ branchStatus === 'ACTIVE' ? ($t('settings.branchStatusActive') || 'ACTIVE') : ($t('settings.branchStatusInactive') || 'INACTIVE') }}
                      </span>
                      <span 
                        v-if="selectedBranchId === (vm.activeBranchId.value || currentBranchId)"
                        class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center gap-1"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                        {{ $t('settings.currentActiveBranch') || 'Current Active Branch' }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium mt-0.5">
                      {{ $t('settings.branchConfigSubtitle') || 'Physical storefront address, contact details, and location coordinates for this branch.' }}
                    </p>
                  </div>
                </div>

                <!-- Branch Picker if multiple branches exist -->
                <div v-if="availableBranches.length > 1" class="flex items-center gap-2 self-start md:self-auto">
                  <label class="text-xs font-mono font-bold text-on-surface-variant shrink-0">{{ $t('settings.switchBranch') || 'Branch:' }}</label>
                  <select
                    v-model="selectedBranchId"
                    @change="onBranchSelected"
                    class="bg-surface-container border border-outline-variant text-xs font-semibold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface cursor-pointer"
                  >
                    <option v-for="b in availableBranches" :key="b.id" :value="b.id">
                      {{ b.name }} {{ b.id === (vm.activeBranchId.value || currentBranchId) ? ' (Active)' : '' }}
                    </option>
                  </select>
                  <button
                    v-if="selectedBranchId !== (vm.activeBranchId.value || currentBranchId)"
                    type="button"
                    @click="makeBranchActive(selectedBranchId)"
                    class="px-3 py-2 rounded-lg bg-surface-container border border-outline-variant hover:border-primary text-primary text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                    :title="$t('settings.makeActiveBranch') || 'Set as Active Workspace Branch'"
                  >
                    {{ $t('settings.makeActive') || 'Set Active' }}
                  </button>
                </div>
              </div>

              <!-- Branch Edit Form Fields -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- Branch Name -->
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.branchName') || 'Branch Name' }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <Building2 class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      type="text" 
                      required
                      v-model="branchName"
                      :placeholder="$t('settings.branchNamePlaceholder') || 'Ex. Main Branch Kariakoo'"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                </div>

                <!-- Branch Status -->
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.branchStatus') || 'Operational Status' }}
                  </label>
                  <div class="relative flex items-center">
                    <Activity class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <select 
                      v-model="branchStatus"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60 cursor-pointer"
                    >
                      <option value="ACTIVE">{{ $t('settings.branchStatusActive') || 'ACTIVE (Operational)' }}</option>
                      <option value="NOT ACTIVE">{{ $t('settings.branchStatusInactive') || 'NOT ACTIVE (Suspended)' }}</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- Branch Phone & Email -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.branchPhone') || 'Branch Phone Number' }}
                  </label>
                  <div class="relative flex items-center">
                    <Phone class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      type="tel" 
                      v-model="branchPhone"
                      placeholder="+255 700 000 000"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container pl-10 pr-3.5 py-2.5 border border-outline-variant text-sm font-semibold rounded-lg outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                </div>

                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.branchEmail') || 'Branch Contact Email' }}
                  </label>
                  <div class="relative flex items-center">
                    <Mail class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      type="email" 
                      v-model="branchEmail"
                      placeholder="branch@dukapor.co"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container pl-10 pr-3.5 py-2.5 border border-outline-variant text-sm font-semibold rounded-lg outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              <!-- Branch Physical Location / Address -->
              <div class="flex flex-col gap-1.5">
                <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                  {{ $t('settings.branchAddress') || 'Branch Physical Address & Location' }}
                </label>
                <div class="relative">
                  <MapPin class="w-4 h-4 text-on-surface-variant absolute left-3.5 top-3 pointer-events-none" />
                  <textarea 
                    rows="3"
                    v-model="branchLocation"
                    :placeholder="$t('settings.branchAddressPlaceholder') || 'Plot 42, Uhuru Street, Kariakoo, Dar es Salaam'"
                    :disabled="!isOwnerOrAdmin"
                    class="w-full bg-surface-container pl-10 pr-3.5 py-2.5 border border-outline-variant text-sm font-semibold rounded-lg outline-none focus:border-primary text-on-surface resize-none disabled:opacity-60"
                  />
                </div>
                <p class="text-[11px] text-on-surface-variant">
                  {{ $t('settings.branchAddressReceiptHelp') || 'This physical location prints on all thermal POS receipts and invoices issued from this branch.' }}
                </p>
              </div>

              <!-- GPS Coordinates (Optional) -->
              <div class="p-4 bg-surface-container/60 border border-outline-variant/40 rounded-xl space-y-3">
                <div class="flex items-center gap-2">
                  <Globe class="w-4 h-4 text-primary" />
                  <h5 class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface">
                    {{ $t('settings.branchCoordinates') || 'GPS Location Coordinates (Optional)' }}
                  </h5>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-mono text-on-surface-variant">{{ $t('settings.branchLatitude') || 'Latitude' }}</label>
                    <input 
                      type="number" 
                      step="any"
                      v-model.number="branchLatitude"
                      placeholder="-6.816083"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-mono rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-mono text-on-surface-variant">{{ $t('settings.branchLongitude') || 'Longitude' }}</label>
                    <input 
                      type="number" 
                      step="any"
                      v-model.number="branchLongitude"
                      placeholder="39.280358"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-mono rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                </div>
                <p class="text-[10px] text-on-surface-variant">
                  {{ $t('settings.branchCoordinatesDesc') || 'Optional latitude and longitude coordinates for map view and delivery dispatch.' }}
                </p>
              </div>

              <!-- Metadata footer for branch -->
              <div v-if="selectedBranchId" class="flex items-center justify-between text-[11px] font-mono text-on-surface-variant/80 pt-2 border-t border-outline-variant/30 flex-wrap gap-2">
                <div class="flex items-center gap-2">
                  <span>Branch ID: <strong class="text-on-surface select-all">{{ selectedBranchId }}</strong></span>
                  <button 
                    type="button" 
                    @click="copyBranchId(selectedBranchId)"
                    class="p-1 hover:text-primary transition-colors cursor-pointer border-0 bg-transparent"
                    title="Copy Branch ID"
                  >
                    <Copy class="w-3.5 h-3.5" />
                  </button>
                </div>
                <div v-if="branchCreatedAt" class="flex items-center gap-3">
                  <span>Registered: {{ formatDate(branchCreatedAt) }}</span>
                </div>
              </div>
            </div>

            <!-- TAB 2: STORE / ENTERPRISE DETAILS -->
            <div v-else-if="profileTab === 'store'" class="space-y-6">
              
              <!-- Store Banner Card -->
              <div class="p-4 bg-surface-container-low border border-outline-variant/60 rounded-xl flex items-start gap-3">
                <div class="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Store class="w-5 h-5" />
                </div>
                <div class="flex-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h4 class="text-sm font-bold text-on-surface">
                      {{ storeName || $t('settings.unnamedStore') || 'Store / Enterprise Organization' }}
                    </h4>
                    <span class="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-primary/10 text-primary border border-primary/20 uppercase">
                      {{ $t('settings.parentOrganization') || 'PARENT STORE' }}
                    </span>
                  </div>
                  <p class="text-xs text-on-surface-variant font-medium mt-0.5">
                    {{ $t('settings.storeDetailsBannerDesc') || 'These enterprise-wide settings (Legal Business Name, Tax PIN/TIN, Base Currency, Timezone) govern accounting and reporting across all branches.' }}
                  </p>
                </div>
              </div>

              <!-- Store Legal Name & TIN -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.storeLegalName') || 'Store / Business Legal Name' }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <Store class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      type="text" 
                      required
                      v-model="storeName"
                      :placeholder="$t('settings.storeLegalNamePlaceholder') || 'Ex. DukaPro Supermarkets Ltd'"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                </div>

                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.tinCode') || 'VAT KRA / TIN Registration Code' }}
                  </label>
                  <div class="relative flex items-center">
                    <FileText class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      type="text" 
                      v-model="storeTin"
                      placeholder="Ex. P0001234567X"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-mono rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              <!-- Currency & Timezone -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.baseCurrency') || 'Reference Base Currency' }}
                  </label>
                  <div class="relative flex items-center">
                    <Coins class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <select 
                      v-model="storeCurrency"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60 cursor-pointer"
                    >
                      <option value="TZS">TZS - Tanzanian Shilling (Default)</option>
                      <option value="USD">USD - United States Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                    </select>
                  </div>
                </div>

                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.timezone') || 'Operational Timezone' }}
                  </label>
                  <div class="relative flex items-center">
                    <Globe class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <select 
                      v-model="storeTimezone"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60 cursor-pointer"
                    >
                      <option value="Africa/Dar_es_Salaam">Africa/Dar_es_Salaam (EAT, UTC+3)</option>
                      <option value="Africa/Nairobi">Africa/Nairobi (EAT, UTC+3)</option>
                      <option value="Africa/Kampala">Africa/Kampala (EAT, UTC+3)</option>
                      <option value="Africa/Kigali">Africa/Kigali (CAT, UTC+2)</option>
                      <option value="UTC">UTC (Coordinated Universal Time)</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- VAT Calculation Mode -->
              <div class="grid grid-cols-1 gap-4">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.vatModeLabel') || 'Checkout VAT Calculation Mode' }}
                  </label>
                  <div class="relative flex items-center">
                    <Percent class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <select
                      v-model="storeVatMode"
                      :disabled="!isOwnerOrAdmin"
                      class="w-full bg-surface-container border border-outline-variant text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface disabled:opacity-60 cursor-pointer"
                    >
                      <option value="INCLUSIVE">{{ $t('settings.vatModeInclusive') || 'VAT Inclusive (Default) — Product prices include 18% VAT' }}</option>
                      <option value="EXCLUSIVE">{{ $t('settings.vatModeExclusive') || 'VAT Exclusive — Add 18% VAT on top of checkout subtotal' }}</option>
                    </select>
                  </div>
                  <p class="text-[11px] text-on-surface-variant">
                    {{ $t('settings.vatModeHint') || 'Choose whether checkout prices already include 18% VAT (Inclusive) or if 18% VAT should be added to the subtotal (Exclusive).' }}
                  </p>
                </div>
              </div>

              <!-- Perpetual COGS Info Card -->
              <div class="p-4 rounded-xl bg-surface-container/60 border border-outline-variant/40 flex items-start gap-3">
                <CheckCircle2 class="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h5 class="text-xs font-bold text-on-surface">
                    {{ $t('settings.perpetualCogsEnabled') || 'Perpetual Inventory & Real-Time COGS Active' }}
                  </h5>
                  <p class="text-xs text-on-surface-variant mt-0.5">
                    {{ $t('settings.perpetualCogsExplanation') || 'Every sales checkout automatically computes weighted cost of goods sold (COGS) and updates inventory asset valuations across all registered store branches.' }}
                  </p>
                </div>
              </div>

              <!-- Registered Branches Overview Table -->
              <div class="space-y-3 pt-2">
                <div class="flex items-center justify-between">
                  <div>
                    <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-on-surface">
                      {{ $t('settings.registeredBranches') || 'Registered Store Branches' }} ({{ availableBranches.length }})
                    </h4>
                    <p class="text-xs text-on-surface-variant">
                      {{ $t('settings.registeredBranchesDesc') || 'Overview of physical branches operating under this enterprise store account.' }}
                    </p>
                  </div>
                </div>

                <div class="border border-outline-variant/60 rounded-xl overflow-hidden bg-surface-container-lowest">
                  <table class="w-full text-left text-xs">
                    <thead class="bg-surface-container font-mono text-[11px] text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/60">
                      <tr>
                        <th class="py-2.5 px-3.5">{{ $t('settings.tableBranchName') || 'Branch Name' }}</th>
                        <th class="py-2.5 px-3.5">{{ $t('settings.tableLocation') || 'Location' }}</th>
                        <th class="py-2.5 px-3.5">{{ $t('settings.tableContact') || 'Contact' }}</th>
                        <th class="py-2.5 px-3.5">{{ $t('settings.tableStatus') || 'Status' }}</th>
                        <th class="py-2.5 px-3.5 text-right">{{ $t('settings.tableAction') || 'Action' }}</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline-variant/40">
                      <tr v-if="availableBranches.length === 0">
                        <td colspan="5" class="py-6 text-center text-on-surface-variant">
                          {{ $t('settings.noBranchesFound') || 'No branches found for this store' }}
                        </td>
                      </tr>
                      <tr 
                        v-for="branch in availableBranches" 
                        :key="branch.id"
                        class="hover:bg-surface-container-low/50 transition-colors"
                      >
                        <td class="py-3 px-3.5 font-bold text-on-surface">
                          <div class="flex items-center gap-2">
                            <span>{{ branch.name }}</span>
                            <span 
                              v-if="branch.id === (vm.activeBranchId.value || currentBranchId)"
                              class="px-1.5 py-0.5 text-[9px] font-bold rounded bg-primary/10 text-primary border border-primary/20"
                            >
                              Active
                            </span>
                          </div>
                        </td>
                        <td class="py-3 px-3.5 text-on-surface-variant truncate max-w-xs">
                          {{ branch.location || '-' }}
                        </td>
                        <td class="py-3 px-3.5 text-on-surface-variant">
                          <div>{{ branch.phone || '-' }}</div>
                          <div class="text-[10px] text-on-surface-variant/70">{{ branch.email || '' }}</div>
                        </td>
                        <td class="py-3 px-3.5">
                          <span 
                            class="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full uppercase"
                            :class="branch.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'"
                          >
                            {{ branch.status || 'ACTIVE' }}
                          </span>
                        </td>
                        <td class="py-3 px-3.5 text-right">
                          <button
                            type="button"
                            @click="switchToEditBranch(branch.id)"
                            class="px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-bold text-xs inline-flex items-center gap-1 cursor-pointer border border-outline-variant/60"
                          >
                            <Building2 class="w-3.5 h-3.5" />
                            <span>{{ $t('settings.editBranch') || 'Configure' }}</span>
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <!-- SECTION 2: MAKER-CHECKER (DUAL-AUTHORIZATION) CONFIGURATION -->
          <div v-else-if="activeSection === 'maker-checker'" class="space-y-6">
            <div v-if="!canAccessMakerChecker" class="p-12 text-center bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-lg mx-auto my-12">
              <ShieldAlert class="w-12 h-12 text-error mx-auto mb-3" />
              <h3 class="text-base font-bold text-on-surface mb-1">Access Denied</h3>
              <p class="text-xs text-on-surface-variant mb-4">You do not have permission to view or manage Maker-Checker dual authorizations.</p>
              <button 
                type="button"
                @click="activeSection = 'profile'"
                class="px-4 py-2 rounded-xl bg-primary text-on-primary font-bold text-xs cursor-pointer border-0"
              >
                Go to Store Profile
              </button>
            </div>

            <template v-else>
              <!-- Sub-tab switcher: Policies vs Pending Approvals -->
              <div class="flex items-center gap-3 border-b border-outline-variant/60 pb-3">
                <button
                  v-if="canManagePolicies"
                  type="button"
                  @click="makerCheckerTab = 'policies'"
                  class="px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0 flex items-center gap-2"
                  :class="makerCheckerTab === 'policies'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'"
                >
                  <ShieldCheck class="w-4 h-4" />
                  <span>{{ $t('settings.activePoliciesTab') }}</span>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                    :class="makerCheckerTab === 'policies' ? 'bg-white/20 text-white' : 'bg-surface-container-highest text-on-surface-variant'"
                  >
                    {{ makerCheckerPolicies.filter(p => p.isEnabled).length }} active
                  </span>
                </button>

                <button
                  v-if="canViewMakerChecker || canApproveMakerChecker"
                  type="button"
                  @click="makerCheckerTab = 'pending'"
                  class="px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border-0 flex items-center gap-2"
                  :class="makerCheckerTab === 'pending'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'"
                >
                  <Clock class="w-4 h-4" />
                  <span>{{ $t('settings.pendingApprovalsTab') }}</span>
                  <span
                    v-if="pendingApprovals.length > 0"
                    class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-white animate-pulse"
                  >
                    {{ pendingApprovals.length }}
                  </span>
                </button>
              </div>

              <!-- TAB 1: POLICIES CONFIGURATION -->
              <div v-if="makerCheckerTab === 'policies' && canManagePolicies" class="space-y-5">
              <!-- Banner Card -->
              <div class="p-4 bg-surface-container-low border border-outline-variant/70 rounded-2xl flex items-start gap-3.5">
                <div class="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5">
                  <ShieldCheck class="w-5 h-5" />
                </div>
                <div class="text-xs text-on-surface-variant leading-relaxed">
                  <h4 class="text-sm font-bold text-on-surface">{{ $t('settings.makerCheckerPoliciesTitle') }}</h4>
                  <p class="mt-0.5">
                    Configure dual-authorization policies across sensitive business operations. When enabled, transactions exceeding the minimum threshold require secondary review and authorization by an authorized checker before taking effect.
                  </p>
                </div>
              </div>

              <!-- Loading spinner -->
              <div v-if="isLoadingPolicies" class="py-12 flex flex-col items-center justify-center gap-2">
                <Loader2 class="w-8 h-8 animate-spin text-primary" />
                <span class="text-xs text-on-surface-variant font-medium">Loading approval policies...</span>
              </div>

              <!-- Policies Grid -->
              <div v-else class="space-y-4">
                <!-- Branch Scope Picker -->
                <div v-if="availableBranches.length > 0" class="p-3 bg-surface-container-low border border-outline-variant/60 rounded-xl flex items-center justify-between gap-3 flex-wrap">
                  <div class="flex items-center gap-2">
                    <Building2 class="w-4 h-4 text-primary" />
                    <div>
                      <span class="text-xs font-bold text-on-surface block">Policy Scope</span>
                      <span class="text-[11px] text-on-surface-variant">Configure enterprise-wide defaults or branch-specific overrides</span>
                    </div>
                  </div>
                  <select
                    v-model="selectedPolicyBranchId"
                    @change="onPolicyBranchChanged"
                    class="bg-surface-container border border-outline-variant text-xs font-bold rounded-lg px-3 py-1.5 outline-none focus:border-primary text-on-surface cursor-pointer"
                  >
                    <option value="">🌐 Store Default (Applies to all branches)</option>
                    <option v-for="b in availableBranches" :key="b.id" :value="b.id">
                      🏪 {{ b.name }} (Branch-specific override)
                    </option>
                  </select>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  v-for="policy in makerCheckerPolicies"
                  :key="policy.actionType"
                  class="p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4"
                  :class="policy.isEnabled 
                    ? 'bg-surface-container-lowest border-primary/30 ring-1 ring-primary/20 shadow-xs' 
                    : 'bg-surface-container-low border-outline-variant/60 opacity-80'"
                >
                  <!-- Card Top Header -->
                  <div class="space-y-2">
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-center gap-3">
                        <div 
                          class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                          :class="policy.isEnabled ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-surface-container-highest border-outline-variant text-on-surface-variant'"
                        >
                          <ShoppingCart v-if="policy.actionType === 'PURCHASE_ORDER'" class="w-5 h-5" />
                          <RotateCcw v-else-if="policy.actionType === 'PURCHASE_RETURN'" class="w-5 h-5" />
                          <RefreshCw v-else-if="policy.actionType === 'SALE_REVERSAL'" class="w-5 h-5" />
                          <Coins v-else-if="policy.actionType === 'CREDIT_SALE'" class="w-5 h-5" />
                          <Landmark v-else-if="policy.actionType === 'EXPENSE_PAYOUT'" class="w-5 h-5" />
                          <Truck v-else-if="policy.actionType === 'STOCK_TRANSFER'" class="w-5 h-5" />
                          <Percent v-else-if="policy.actionType === 'SALE_DISCOUNT'" class="w-5 h-5" />
                          <Sliders v-else class="w-5 h-5" />
                        </div>
                        <div>
                          <h4 class="text-sm font-bold text-on-surface leading-tight">{{ getActionLabel(policy.actionType) }}</h4>
                          <span class="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant font-semibold">
                            {{ policy.actionType }}
                          </span>
                        </div>
                      </div>

                      <!-- Enforce Toggle Switch -->
                      <label class="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          v-model="policy.isEnabled"
                          class="sr-only peer"
                        />
                        <div class="w-9 h-5 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                      </label>
                    </div>

                    <p class="text-xs text-on-surface-variant font-medium leading-relaxed">
                      {{ getActionDesc(policy.actionType) }}
                    </p>
                  </div>

                  <!-- Policy Config Fields -->
                  <div class="space-y-3 pt-3 border-t border-outline-variant/40 text-xs">
                    <!-- Max Cashier Discount % (only for SALE_DISCOUNT) -->
                    <div v-if="policy.actionType === 'SALE_DISCOUNT'" class="space-y-1">
                      <div class="flex items-center justify-between">
                        <label class="font-bold text-on-surface">Max Cashier Discount Limit (%)</label>
                        <span class="text-[10px] font-mono text-on-surface-variant">Above this requires supervisor</span>
                      </div>
                      <div class="relative">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          v-model.number="policy.maxCashierDiscountPercent"
                          placeholder="5.00"
                          class="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none font-mono font-bold text-on-surface"
                        />
                      </div>
                    </div>
                    <!-- Min Amount Threshold -->
                    <div class="space-y-1">
                      <div class="flex items-center justify-between">
                        <label class="font-bold text-on-surface">{{ $t('settings.minAmountThreshold', { currency: storeCurrency }) }}</label>
                        <span class="text-[10px] font-mono text-on-surface-variant">0 = All amounts</span>
                      </div>
                      <div class="relative">
                        <MoneyInput
                          min="0"
                          step="1000"
                          v-model.number="policy.minAmountThreshold"
                          placeholder="0"
                          class="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none font-mono font-bold text-on-surface"
                        />
                      </div>
                    </div>

                    <!-- Allowed Checker Role -->
                    <div class="space-y-1">
                      <label class="font-bold text-on-surface block">{{ $t('settings.allowedCheckerRole') }}</label>
                      <select
                        v-model="policy.allowedCheckerRole"
                        class="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none font-semibold text-on-surface"
                      >
                        <option value="ADMIN">Store Administrator (or higher)</option>
                        <option value="MANAGER">Store Manager (or higher)</option>
                        <option value="SUPER_ADMIN">Store Owner / Super Admin only</option>
                      </select>
                    </div>

                    <!-- Distinct Checker & Owner Bypass Checkboxes -->
                    <div class="space-y-2 pt-1">
                      <label class="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          v-model="policy.enforceDistinctChecker"
                          class="rounded border-outline-variant text-primary focus:ring-primary/30 mt-0.5"
                        />
                        <div>
                          <span class="font-bold text-on-surface block text-[11px]">{{ $t('settings.distinctChecker') }}</span>
                          <span class="text-[10px] text-on-surface-variant font-medium leading-tight block">{{ $t('settings.distinctCheckerDesc') }}</span>
                        </div>
                      </label>

                      <label class="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          v-model="policy.allowOwnerSelfApproval"
                          class="rounded border-outline-variant text-primary focus:ring-primary/30 mt-0.5"
                        />
                        <div>
                          <span class="font-bold text-on-surface block text-[11px]">{{ $t('settings.ownerSelfApproval') }}</span>
                          <span class="text-[10px] text-on-surface-variant font-medium leading-tight block">{{ $t('settings.ownerSelfApprovalDesc') }}</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <!-- Save Policy Action -->
                  <div class="pt-2 flex justify-end">
                    <button
                      type="button"
                      @click="handleSavePolicy(policy)"
                      :disabled="savingPolicyAction === policy.actionType"
                      class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border-0 shadow-xs"
                      :class="policy.isEnabled 
                        ? 'bg-primary text-on-primary hover:bg-primary/90' 
                        : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'"
                    >
                      <Loader2 v-if="savingPolicyAction === policy.actionType" class="w-3.5 h-3.5 animate-spin" />
                      <Save v-else class="w-3.5 h-3.5" />
                      <span>Save Policy</span>
                    </button>
                  </div>
                </div>
              </div>
              </div>
            </div>

            <!-- TAB 2: PENDING APPROVALS QUEUE -->
            <div v-else-if="makerCheckerTab === 'pending' && (canViewMakerChecker || canApproveMakerChecker)" class="space-y-4">
              <!-- Refresh & Status Header -->
              <div class="flex items-center justify-between">
                <div class="text-xs text-on-surface-variant font-medium">
                  Review and action pending authorization requests across your store.
                </div>
                <button
                  type="button"
                  @click="fetchPendingApprovals"
                  :disabled="isLoadingPending"
                  class="px-3 py-1.5 rounded-lg text-xs font-bold bg-surface-container hover:bg-surface-container-high text-on-surface transition-all flex items-center gap-1.5 cursor-pointer border-0"
                >
                  <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoadingPending }" />
                  <span>Refresh</span>
                </button>
              </div>

              <!-- Loading state -->
              <div v-if="isLoadingPending" class="py-12 flex flex-col items-center justify-center gap-2">
                <Loader2 class="w-8 h-8 animate-spin text-primary" />
                <span class="text-xs text-on-surface-variant font-medium">Loading pending requests...</span>
              </div>

              <!-- Empty state -->
              <div
                v-else-if="pendingApprovals.length === 0"
                class="py-16 px-4 bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/70 text-center flex flex-col items-center justify-center gap-3"
              >
                <div class="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck class="w-7 h-7" />
                </div>
                <div>
                  <h4 class="text-sm font-bold text-on-surface">{{ $t('settings.noPendingRequests') }}</h4>
                  <p class="text-xs text-on-surface-variant max-w-sm mt-1">
                    All maker-checker requests have been processed or none are currently pending authorization.
                  </p>
                </div>
              </div>

              <!-- Pending Requests Cards -->
              <div v-else class="space-y-3">
                <div
                  v-for="req in pendingApprovals"
                  :key="req.id"
                  class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/70 hover:border-outline-variant transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div class="space-y-1.5 min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-700 border border-amber-500/20">
                        {{ req.actionType }}
                      </span>
                      <span class="font-mono text-xs font-bold text-primary">
                        {{ req.requestNumber }}
                      </span>
                      <span v-if="req.branchName" class="text-[11px] text-on-surface-variant font-medium">
                        • {{ req.branchName }}
                      </span>
                      <span class="text-[11px] text-on-surface-variant font-medium">
                        • {{ formatDateTime(req.createdAt) }}
                      </span>
                    </div>

                    <h5 class="text-sm font-bold text-on-surface truncate">{{ formatEmbeddedAmounts(req.title) }}</h5>
                    
                    <p v-if="req.description" class="text-xs text-on-surface-variant font-medium line-clamp-2">
                      {{ formatEmbeddedAmounts(req.description) }}
                    </p>

                    <div class="flex items-center gap-4 text-xs pt-1 text-on-surface-variant">
                      <span v-if="req.amount != null" class="font-bold text-primary font-mono">
                        Amount: {{ formatCurrency(req.amount) }}
                      </span>
                      <span v-if="req.makerName">
                        Requested by: <strong class="text-on-surface">{{ req.makerName }}</strong>
                      </span>
                    </div>
                  </div>

                  <!-- Action Buttons -->
                  <div class="flex items-center gap-2 flex-wrap shrink-0 self-end md:self-center">
                    <button
                      type="button"
                      @click="openDetailsModal(req)"
                      class="px-3 py-2 rounded-lg text-xs font-bold bg-surface-container-high hover:bg-surface-container-highest text-on-surface transition-colors flex items-center gap-1.5 cursor-pointer border border-outline-variant/40"
                    >
                      <Eye class="w-3.5 h-3.5 text-primary" />
                      <span>View Details</span>
                    </button>

                    <button
                      v-if="canApproveMakerChecker"
                      type="button"
                      @click="openDecisionModal(req, 'reject')"
                      class="px-3.5 py-2 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 border border-rose-500/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <X class="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>

                    <button
                      v-if="canApproveMakerChecker"
                      type="button"
                      @click="openDecisionModal(req, 'approve')"
                      class="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer border-0 shadow-xs"
                    >
                      <CheckCircle2 class="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Decision Modal (Approve / Reject) -->
            <Modal
              :is-open="showDecisionModal"
              :on-close="() => { showDecisionModal = false; }"
              :title="decisionType === 'approve' ? 'Approve Authorization Request' : 'Reject Authorization Request'"
              :subtitle="activeRequest ? `${activeRequest.requestNumber} • ${formatEmbeddedAmounts(activeRequest.title)}` : ''"
              max-width="max-w-md"
            >
              <div class="space-y-4">
                <div v-if="activeRequest" class="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs space-y-1.5">
                  <div class="flex justify-between">
                    <span class="text-on-surface-variant font-medium">Action:</span>
                    <span class="font-bold text-on-surface">{{ getActionLabel(activeRequest.actionType) }}</span>
                  </div>
                  <div v-if="activeRequest.amount != null" class="flex justify-between">
                    <span class="text-on-surface-variant font-medium">Amount:</span>
                    <span class="font-bold text-primary">{{ formatCurrency(activeRequest.amount) }}</span>
                  </div>
                  <div v-if="activeRequest.makerName" class="flex justify-between">
                    <span class="text-on-surface-variant font-medium">Requested By:</span>
                    <span class="font-bold text-on-surface">{{ activeRequest.makerName }}</span>
                  </div>
                  <div v-if="activeRequest.description" class="pt-1 text-[11px] text-on-surface-variant border-t border-outline-variant/40">
                    {{ formatEmbeddedAmounts(activeRequest.description) }}
                  </div>
                  <div class="pt-1.5 border-t border-outline-variant/40 flex justify-end">
                    <button
                      type="button"
                      @click="inspectFromDecisionModal"
                      class="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
                    >
                      <Eye class="w-3.5 h-3.5" />
                      <span>View Full Request & Product Details</span>
                    </button>
                  </div>
                </div>

                <!-- Rejection Reason (Required) -->
                <div v-if="decisionType === 'reject'" class="space-y-1.5">
                  <label class="text-xs font-bold text-error block">
                    Rejection Reason <span class="text-error">*</span>
                  </label>
                  <textarea
                    v-model="decisionNotes"
                    rows="3"
                    class="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-outline-variant focus:border-error focus:ring-1 focus:ring-error outline-none text-on-surface resize-none"
                    placeholder="Explain why this request is being rejected..."
                  ></textarea>
                </div>

                <!-- Approval Notes (Optional) -->
                <div v-else class="space-y-1.5">
                  <label class="text-xs font-bold text-on-surface block">
                    Approval Notes <span class="text-on-surface-variant font-normal">(Optional)</span>
                  </label>
                  <textarea
                    v-model="decisionNotes"
                    rows="3"
                    class="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary outline-none text-on-surface resize-none"
                    placeholder="Add authorization comments, verification references..."
                  ></textarea>
                </div>
              </div>

              <template #footer>
                <button
                  type="button"
                  @click="showDecisionModal = false"
                  class="px-4 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors cursor-pointer border-0"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  @click="submitDecision"
                  :disabled="isSubmittingDecision"
                  class="px-5 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer border-0 disabled:opacity-50"
                  :class="decisionType === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'"
                >
                  <Loader2 v-if="isSubmittingDecision" class="w-3.5 h-3.5 animate-spin" />
                  <CheckCircle2 v-else-if="decisionType === 'approve'" class="w-3.5 h-3.5" />
                  <ShieldAlert v-else class="w-3.5 h-3.5" />
                  <span>{{ decisionType === 'approve' ? 'Confirm Approval' : 'Confirm Rejection' }}</span>
                </button>
              </template>
            </Modal>

            <!-- Request Full Details Modal -->
            <MakerCheckerRequestDetailsModal
              :is-open="showDetailsModal"
              :on-close="() => { showDetailsModal = false; }"
              :request="detailsRequest"
              :details="requestDetails"
              :is-loading="isLoadingDetails"
              :can-approve="canApproveMakerChecker"
              :action-label="detailsRequest ? getActionLabel(detailsRequest.actionType) : ''"
              :currency-code="storeCurrency || 'TZS'"
              @approve="handleApproveFromDetails"
              @reject="handleRejectFromDetails"
            />
            </template>

          </div>

          <!-- SECTION 3: BRANCH DISCOUNTS & PROMOTIONAL RULES -->
          <div v-else-if="activeSection === 'discounts'" class="space-y-6">
            <!-- Header Banner & Action Bar -->
            <div class="p-4 bg-surface-container-low border border-outline-variant/60 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Tag class="w-5 h-5" />
                </div>
                <div>
                  <h4 class="text-sm font-bold text-on-surface">Branch Promotional Campaigns</h4>
                  <p class="text-xs text-on-surface-variant font-medium mt-0.5">
                    Configure localized percentage or fixed-amount promotional discount rules for this branch.
                  </p>
                </div>
              </div>

              <!-- Branch Picker & Add Button -->
              <div class="flex items-center gap-2 flex-wrap">
                <select
                  v-model="selectedDiscountBranchId"
                  @change="loadBranchDiscounts(selectedDiscountBranchId)"
                  class="bg-surface-container border border-outline-variant text-xs font-bold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface cursor-pointer"
                >
                  <option v-for="b in availableBranches" :key="b.id" :value="b.id">
                    🏪 {{ b.name }} {{ b.id === (vm.activeBranchId.value || currentBranchId) ? '(Active)' : '' }}
                  </option>
                </select>

                <button
                  type="button"
                  @click="showCreatePromoModal = true"
                  class="px-3.5 py-2 rounded-lg bg-primary text-on-primary font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs hover:bg-primary/90 transition-all border-0"
                >
                  <Plus class="w-4 h-4" />
                  <span>Create Promotion</span>
                </button>
              </div>
            </div>

            <!-- Promotional Rules Table -->
            <div class="border border-outline-variant/60 rounded-xl overflow-hidden bg-surface-container-lowest">
              <div v-if="isLoadingDiscountRules" class="py-12 flex flex-col items-center justify-center gap-2">
                <Loader2 class="w-7 h-7 animate-spin text-primary" />
                <span class="text-xs text-on-surface-variant font-medium">Loading promotional rules...</span>
              </div>

              <table v-else class="w-full text-left text-xs">
                <thead class="bg-surface-container font-mono text-[11px] text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/60">
                  <tr>
                    <th class="py-2.5 px-3.5">Campaign Name</th>
                    <th class="py-2.5 px-3.5">Discount Value</th>
                    <th class="py-2.5 px-3.5">Scope</th>
                    <th class="py-2.5 px-3.5">Min Order</th>
                    <th class="py-2.5 px-3.5">Valid Dates</th>
                    <th class="py-2.5 px-3.5">Status</th>
                    <th class="py-2.5 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline-variant/40">
                  <tr v-if="branchDiscountRules.length === 0">
                    <td colspan="7" class="py-10 text-center text-on-surface-variant">
                      <Tag class="w-8 h-8 mx-auto text-outline-variant mb-2" />
                      <p class="font-medium text-xs">No active promotional discount rules found for this branch.</p>
                      <button
                        type="button"
                        @click="showCreatePromoModal = true"
                        class="mt-2 text-xs text-primary font-bold hover:underline cursor-pointer bg-transparent border-0"
                      >
                        + Create First Promotional Campaign
                      </button>
                    </td>
                  </tr>

                  <tr v-for="rule in branchDiscountRules" :key="rule.id" class="hover:bg-surface-container-low/50 transition-colors">
                    <td class="py-3 px-3.5 font-bold text-on-surface">
                      <div class="flex items-center gap-2">
                        <Tag class="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{{ rule.ruleName }}</span>
                      </div>
                    </td>
                    <td class="py-3 px-3.5 font-mono font-black text-emerald-600">
                      {{ rule.discountType === 'PERCENTAGE' ? `${rule.discountValue}% OFF` : `-${formatCurrency(rule.discountValue)}` }}
                    </td>
                    <td class="py-3 px-3.5">
                      <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-surface-container text-on-surface-variant uppercase">
                        {{ rule.scope }}
                      </span>
                    </td>
                    <td class="py-3 px-3.5 font-mono text-on-surface-variant">
                      {{ rule.minOrderAmount ? formatCurrency(rule.minOrderAmount) : 'None (All)' }}
                    </td>
                    <td class="py-3 px-3.5 text-on-surface-variant text-[11px] font-mono">
                      {{ rule.startsAt ? new Date(rule.startsAt).toLocaleDateString() : 'Immediate' }} &rarr; {{ rule.endsAt ? new Date(rule.endsAt).toLocaleDateString() : 'Open-ended' }}
                    </td>
                    <td class="py-3 px-3.5">
                      <span
                        class="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full uppercase"
                        :class="rule.isActive ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-surface-container text-on-surface-variant'"
                      >
                        {{ rule.isActive ? 'ACTIVE' : 'INACTIVE' }}
                      </span>
                    </td>
                    <td class="py-3 px-3.5 text-right">
                      <button
                        v-if="rule.id"
                        type="button"
                        @click="handleDeletePromoRule(rule.id)"
                        class="p-1.5 hover:bg-error-container/30 text-outline hover:text-error rounded-lg transition-colors cursor-pointer border-0 bg-transparent"
                        title="Delete Rule"
                      >
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Create Promotional Rule Modal -->
            <Modal
              :is-open="showCreatePromoModal"
              :on-close="() => { showCreatePromoModal = false; }"
              title="Create Branch Promotional Campaign"
            >
              <form @submit.prevent="handleSavePromoRule" class="space-y-4 text-xs">
                <div class="space-y-1">
                  <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">Campaign Name *</label>
                  <input
                    v-model="promoForm.ruleName"
                    type="text"
                    required
                    placeholder="e.g. Ramadan 10% Discount, Weekend Sale"
                    class="w-full bg-surface-container border border-outline-variant text-xs font-semibold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface"
                  />
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">Discount Type *</label>
                    <select
                      v-model="promoForm.discountType"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-semibold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface cursor-pointer"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED_AMOUNT">Fixed Amount (TZS)</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">
                      Value ({{ promoForm.discountType === 'PERCENTAGE' ? '%' : storeCurrency }}) *
                    </label>
                    <MoneyInput
                      v-model.number="promoForm.discountValue"
                      :enabled="promoForm.discountType !== 'PERCENTAGE'"
                      step="any"
                      min="0.1"
                      required
                      placeholder="e.g. 5 or 2000"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-mono font-bold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">Applicable Scope</label>
                    <select
                      v-model="promoForm.scope"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-semibold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface cursor-pointer"
                    >
                      <option value="ALL_PRODUCTS">All Products (Entire Store)</option>
                      <option value="CATEGORY">Specific Category</option>
                      <option value="PRODUCT">Specific Product</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">Min Order Amount (0 = None)</label>
                    <MoneyInput
                      v-model.number="promoForm.minOrderAmount"
                      step="500"
                      min="0"
                      placeholder="0"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-mono font-bold rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">Start Date (Optional)</label>
                    <input
                      v-model="promoForm.startsAt"
                      type="date"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-mono rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-bold text-on-surface block uppercase tracking-wider text-[11px]">End Date (Optional)</label>
                    <input
                      v-model="promoForm.endsAt"
                      type="date"
                      class="w-full bg-surface-container border border-outline-variant text-xs font-mono rounded-lg px-3 py-2 outline-none focus:border-primary text-on-surface"
                    />
                  </div>
                </div>

                <label class="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    v-model="promoForm.isActive"
                    class="rounded border-outline-variant text-primary focus:ring-primary/30"
                  />
                  <span class="font-bold text-on-surface">Activate this promotion immediately</span>
                </label>

                <div class="pt-4 border-t border-outline-variant/60 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    @click="showCreatePromoModal = false"
                    class="px-4 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-bold text-xs rounded-lg cursor-pointer border border-outline-variant/60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    :disabled="isSavingPromoRule"
                    class="px-5 py-2 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 flex items-center gap-1.5 cursor-pointer shadow-xs border-0"
                  >
                    <Loader2 v-if="isSavingPromoRule" class="w-3.5 h-3.5 animate-spin" />
                    <Save v-else class="w-3.5 h-3.5" />
                    <span>Create Campaign</span>
                  </button>
                </div>
              </form>
            </Modal>
          </div>

          <!-- SECTION 4: HARDWARE & BARCODE SCANNER -->
          <div v-else-if="activeSection === 'hardware'" class="space-y-6">
            <!-- Hardware scanner overview card -->
            <div class="p-5 bg-surface-container border border-outline-variant rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <QrCode class="w-6 h-6" />
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <h4 class="text-base font-bold text-on-surface">2D Barcode Scanner (USB HID Engine)</h4>
                    <span 
                      v-if="lastScannedBarcode"
                      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                    >
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      {{ $t('settings.scannerActiveVerified') }}
                    </span>
                    <span 
                      v-else
                      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20"
                    >
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      {{ $t('settings.scannerListening') }}
                    </span>
                  </div>
                  <p class="text-xs text-on-surface-variant font-medium mt-1">
                    {{ $t('settings.scannerMode') }} • 
                    {{ $t('settings.tableStatus') }}: <span class="font-mono font-bold" :class="lastScannedBarcode ? 'text-emerald-600' : 'text-amber-600'">{{ lastScannedBarcode ? $t('settings.scannerLastScanned', { code: lastScannedBarcode }) : $t('settings.scannerScanToVerify') }}</span>
                  </p>
                </div>
              </div>
              <div class="flex gap-2 shrink-0">
                <button 
                  type="button" 
                  @click="playPOSSound('success')"
                  class="px-3.5 py-2 bg-surface-container-high hover:bg-surface-container-highest text-xs font-bold rounded-lg border border-outline-variant transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 class="w-3.5 h-3.5 text-primary" />
                  <span>{{ $t('settings.testBeep') }}</span>
                </button>
                <button 
                  type="button" 
                  @click="playPOSSound('error')"
                  class="px-3.5 py-2 bg-surface-container-high hover:bg-surface-container-highest text-xs font-bold rounded-lg border border-outline-variant transition-colors flex items-center gap-1.5 cursor-pointer text-error"
                >
                  <VolumeX class="w-3.5 h-3.5 text-error" />
                  <span>{{ $t('settings.testError') }}</span>
                </button>
              </div>
            </div>

            <!-- Live Barcode Scanner Test Bench -->
            <div class="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex flex-col gap-4">
              <div class="flex justify-between items-center pb-3 border-b border-outline-variant/60">
                <div>
                  <h4 class="text-sm font-bold text-on-surface uppercase tracking-tight flex items-center gap-2">
                    <Activity class="w-4 h-4 text-primary" />
                    <span>{{ $t('settings.scannerBenchTitle') }}</span>
                  </h4>
                  <p class="text-xs text-on-surface-variant font-medium mt-0.5">{{ $t('settings.scannerBenchDesc') }}</p>
                </div>
                <span class="text-xs font-mono font-bold text-primary px-3 py-1 bg-primary/10 rounded-md border border-primary/20">
                  {{ $t('settings.readyToScan') }}
                </span>
              </div>

              <!-- Scanner result indicator box -->
              <div class="p-4 bg-surface rounded-xl border border-outline-variant/80 flex flex-col md:flex-row justify-between items-center gap-4 min-h-[72px]">
                <div>
                  <span class="text-[11px] font-mono font-bold text-on-surface-variant uppercase tracking-wider block mb-0.5">{{ $t('settings.lastScannedValue') }}</span>
                  <p class="text-lg font-mono font-black text-primary tracking-wide">
                    {{ lastScannedBarcode || $t('settings.scanPlaceholderBarcode') }}
                  </p>
                </div>

                <div v-if="scanStats.lastScanDuration > 0" class="flex gap-4 shrink-0 text-right">
                  <div>
                    <span class="text-[10px] font-mono text-on-surface-variant block uppercase">{{ $t('settings.latency') }}</span>
                    <span class="text-xs font-mono font-bold text-emerald-600">{{ scanStats.lastScanDuration }} ms</span>
                  </div>
                  <div>
                    <span class="text-[10px] font-mono text-on-surface-variant block uppercase">{{ $t('settings.length') }}</span>
                    <span class="text-xs font-mono font-bold text-on-surface">{{ $t('settings.charsCount', { count: scanStats.characterCount }) }}</span>
                  </div>
                  <div>
                    <span class="text-[10px] font-mono text-on-surface-variant block uppercase">{{ $t('settings.deviceType') }}</span>
                    <span class="text-xs font-mono font-bold text-primary">{{ $t('settings.hardwareHid') }}</span>
                  </div>
                </div>
              </div>

              <!-- Recent Scan History Log Table -->
              <div v-if="scanHistory.length > 0" class="mt-2">
                <span class="text-[11px] font-mono font-bold text-on-surface-variant uppercase tracking-wider block mb-2">{{ $t('settings.scanSessionLog') }}</span>
                <div class="max-h-40 overflow-y-auto border border-outline-variant/60 rounded-lg divide-y divide-outline-variant/40 bg-surface">
                  <div 
                    v-for="(item, idx) in scanHistory" 
                    :key="idx"
                    class="p-2.5 px-4 flex justify-between items-center text-xs hover:bg-surface-container/30 transition-colors"
                  >
                    <span class="font-mono font-bold text-on-surface">{{ item.barcode }}</span>
                    <div class="flex items-center gap-4 text-on-surface-variant font-medium text-[11px]">
                      <span>{{ $t('settings.msBurst', { speed: item.speedMs }) }}</span>
                      <span>{{ new Date(item.timestamp).toLocaleTimeString() }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Hardware behavior options -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="p-4 bg-surface-container-low border border-outline-variant rounded-xl flex items-center justify-between">
                <div>
                  <h5 class="text-xs font-bold text-on-surface">{{ $t('settings.autoAddOnScan') }}</h5>
                  <p class="text-[11px] text-on-surface-variant font-medium mt-0.5">{{ $t('settings.autoAddOnScanDesc') }}</p>
                </div>
                <input type="checkbox" checked class="w-4 h-4 accent-primary cursor-pointer" />
              </div>

              <div class="p-4 bg-surface-container-low border border-outline-variant rounded-xl flex items-center justify-between">
                <div>
                  <h5 class="text-xs font-bold text-on-surface">{{ $t('settings.audioFeedback') }}</h5>
                  <p class="text-[11px] text-on-surface-variant font-medium mt-0.5">{{ $t('settings.audioFeedbackDesc') }}</p>
                </div>
                <input type="checkbox" checked class="w-4 h-4 accent-primary cursor-pointer" />
              </div>
            </div>
          </div>

          <!-- SECTION 5: ACCOUNT & PROFILE -->
          <div v-else-if="activeSection === 'account'" class="space-y-6">
            <!-- Subview Switcher Pills -->
            <div class="flex flex-wrap items-center gap-2 pb-4 border-b border-outline-variant/60">
              <button
                type="button"
                @click="accountSubView = 'overview'"
                class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
                :class="accountSubView === 'overview' 
                  ? 'bg-primary text-on-primary shadow-xs' 
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
              >
                <User class="w-4 h-4" />
                <span>{{ $t('profile.accountOverview') }}</span>
              </button>

              <button
                type="button"
                @click="accountSubView = 'identity'"
                class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
                :class="accountSubView === 'identity' 
                  ? 'bg-primary text-on-primary shadow-xs' 
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
              >
                <UserCog class="w-4 h-4" />
                <span>{{ $t('settings.editIdentity') }}</span>
              </button>

              <button
                type="button"
                @click="accountSubView = 'password'"
                class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
                :class="accountSubView === 'password' 
                  ? 'bg-primary text-on-primary shadow-xs' 
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
              >
                <Lock class="w-4 h-4" />
                <span>{{ $t('settings.changePassword') }}</span>
              </button>

              <button
                type="button"
                @click="goToTwoFactorSubView"
                class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
                :class="accountSubView === 'two-factor' 
                  ? 'bg-primary text-on-primary shadow-xs' 
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
              >
                <ShieldCheck class="w-4 h-4" />
                <span>Two-Factor Auth (2FA)</span>
              </button>

              <button
                v-if="isManagerOrAdmin"
                type="button"
                @click="accountSubView = 'pin'"
                class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border-0"
                :class="accountSubView === 'pin' 
                  ? 'bg-primary text-on-primary shadow-xs' 
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
              >
                <KeyRound class="w-4 h-4" />
                <span>Supervisor PIN</span>
              </button>
            </div>

            <!-- SUBVIEW 1: OVERVIEW -->
            <div v-if="accountSubView === 'overview'" class="space-y-6 animate-fade-in">
              <!-- Account Hero / Summary Card -->
              <div class="p-6 bg-gradient-to-br from-surface-container-low to-surface-container-lowest border border-outline-variant rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-sm">
                <div class="flex items-center gap-4">
                  <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-primary-container text-on-primary font-black text-xl flex items-center justify-center shadow-md uppercase tracking-wider shrink-0 border-2 border-white/20">
                    {{ userInitials }}
                  </div>
                  <div class="space-y-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <h4 class="text-lg font-black text-on-surface">{{ formInfo.fullName || userName }}</h4>
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary-container/30 text-primary border border-primary/30 uppercase">
                        {{ userRole || 'ADMIN' }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium">
                      User ID: <span class="font-mono text-on-surface font-semibold select-all">{{ userId || 'N/A' }}</span> • {{ $t('topNav.branch') }}: <span class="font-semibold text-on-surface">{{ currentBranchName }}</span>
                    </p>
                  </div>
                </div>
              </div>

              <!-- Quick Info Badges -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div class="p-3.5 bg-surface-container-low rounded-xl border border-outline-variant/60 flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center shrink-0">
                    <Phone class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <span class="text-[10px] font-bold text-on-surface-variant block uppercase">{{ $t('customers.phone') }}</span>
                    <span class="font-mono font-semibold text-on-surface truncate block">{{ formInfo.phone || 'No phone set' }}</span>
                  </div>
                </div>

                <div class="p-3.5 bg-surface-container-low rounded-xl border border-outline-variant/60 flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center shrink-0">
                    <Mail class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <span class="text-[10px] font-bold text-on-surface-variant block uppercase">{{ $t('customers.email') }}</span>
                    <span class="font-semibold text-on-surface truncate block">{{ formInfo.email || 'No email set' }}</span>
                  </div>
                </div>

                <div class="p-3.5 bg-surface-container-low rounded-xl border border-outline-variant/60 flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center shrink-0">
                    <Building2 class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <span class="text-[10px] font-bold text-on-surface-variant block uppercase">{{ $t('topNav.branch') }}</span>
                    <span class="font-semibold text-on-surface truncate block">{{ currentBranchName }}</span>
                  </div>
                </div>
              </div>

              <!-- Profile Sections Quick Grid -->
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <!-- Personal Info Card -->
                <div class="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex flex-col justify-between space-y-4 hover:border-primary/50 transition-colors">
                  <div class="space-y-2">
                    <div class="flex items-center gap-2 text-on-surface">
                      <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center">
                        <User class="w-4 h-4" />
                      </div>
                      <h5 class="text-sm font-bold">{{ $t('settings.personalInfo') }}</h5>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium leading-relaxed">
                      Update your display name, contact phone number, and support email address used across invoices and registers.
                    </p>
                  </div>
                  <button
                    type="button"
                    @click="accountSubView = 'identity'"
                    class="px-4 py-2.5 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-primary/90 transition-all flex items-center gap-1.5 cursor-pointer self-start shadow-xs"
                  >
                    <span>{{ $t('settings.editIdentity') }}</span>
                    <ArrowRight class="w-3.5 h-3.5" />
                  </button>
                </div>

                <!-- Security & Password Card -->
                <div class="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex flex-col justify-between space-y-4 hover:border-error/50 transition-colors">
                  <div class="space-y-2">
                    <div class="flex items-center gap-2 text-on-surface">
                      <div class="w-8 h-8 rounded-lg bg-error-container/30 text-error flex items-center justify-center">
                        <Lock class="w-4 h-4" />
                      </div>
                      <h5 class="text-sm font-bold">{{ $t('settings.securityPassword') }}</h5>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium leading-relaxed">
                      Modify your account login credentials, reset old security passcodes, and keep your terminal access protected.
                    </p>
                  </div>
                  <button
                    type="button"
                    @click="accountSubView = 'password'"
                    class="px-4 py-2.5 bg-error text-on-error text-xs font-bold rounded-lg hover:bg-error/90 transition-all flex items-center gap-1.5 cursor-pointer self-start shadow-xs text-white"
                  >
                    <span>{{ $t('settings.changePassword') }}</span>
                    <ArrowRight class="w-3.5 h-3.5" />
                  </button>
                </div>

                <!-- Two-Factor Authentication (2FA) Card -->
                <div class="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex flex-col justify-between space-y-4 hover:border-emerald-500/50 transition-colors">
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2 text-on-surface">
                        <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-600 flex items-center justify-center">
                          <ShieldCheck class="w-4 h-4" />
                        </div>
                        <h5 class="text-sm font-bold">2FA Security</h5>
                      </div>
                      <span 
                        v-if="twoFactorEnabled"
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-700 border border-emerald-500/30"
                      >
                        ACTIVE
                      </span>
                      <span 
                        v-else-if="twoFactorRemindAt"
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-700 border border-amber-500/30"
                      >
                        REMINDER SET
                      </span>
                      <span 
                        v-else
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-surface-container text-on-surface-variant border border-outline-variant"
                      >
                        OFF
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium leading-relaxed">
                      Google Authenticator Two-Factor Authentication. Requires a 6-digit TOTP code on login.
                    </p>
                  </div>
                  <button
                    type="button"
                    @click="goToTwoFactorSubView"
                    class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer self-start shadow-xs"
                  >
                    <span>Configure 2FA</span>
                    <ArrowRight class="w-3.5 h-3.5" />
                  </button>
                </div>

                <!-- Desktop & OS Notifications Card -->
                <div class="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex flex-col justify-between space-y-4 hover:border-primary/50 transition-colors">
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2 text-on-surface">
                        <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center">
                          <BellRing class="w-4 h-4" />
                        </div>
                        <h5 class="text-sm font-bold">Desktop & Badges</h5>
                      </div>
                      <span 
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                        :class="isDesktopApp ? 'bg-primary-container/30 text-primary border border-primary/30' : (desktopPermState === 'granted' ? 'bg-emerald-500/20 text-emerald-700 border border-emerald-500/30' : 'bg-surface-container text-on-surface-variant border border-outline-variant')"
                      >
                        {{ isDesktopApp ? 'ELECTRON DESKTOP' : (desktopPermState === 'granted' ? 'ACTIVE' : 'OPTIONAL') }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium leading-relaxed">
                      {{ isDesktopApp 
                        ? 'Native OS notifications, taskbar overlay badge, and dock indicators are active.' 
                        : 'Receive desktop notifications outside the app and an icon badge counter on your browser tab.' }}
                    </p>
                  </div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <button
                      v-if="!isDesktopApp && desktopPermState !== 'granted'"
                      type="button"
                      @click="requestDesktopNotifications"
                      class="px-3 py-2 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-primary/90 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Laptop class="w-3.5 h-3.5" />
                      <span>Enable Alerts</span>
                    </button>
                    <button
                      type="button"
                      @click="sendTestDesktopNotification"
                      class="px-3 py-2 bg-surface-container-high hover:bg-surface-container text-on-surface text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer border border-outline-variant"
                      title="Send a sample desktop notification and badge counter"
                    >
                      <Bell class="w-3.5 h-3.5 text-primary" />
                      <span>Test Alert</span>
                    </button>
                  </div>
                </div>

                <!-- Supervisor POS PIN Card -->
                <div v-if="isManagerOrAdmin" class="p-5 bg-surface-container-low border border-outline-variant rounded-xl flex flex-col justify-between space-y-4 hover:border-primary/50 transition-colors">
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2 text-on-surface">
                        <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center">
                          <KeyRound class="w-4 h-4" />
                        </div>
                        <h5 class="text-sm font-bold">Supervisor PIN</h5>
                      </div>
                      <span 
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                        :class="hasSupervisorPin ? 'bg-emerald-500/20 text-emerald-700 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-700 border border-amber-500/30'"
                      >
                        {{ hasSupervisorPin ? 'CONFIGURED' : 'NOT SET' }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant font-medium leading-relaxed">
                      4-digit PIN for rapid in-person checkout discount approvals and supervisor overrides on till terminals.
                    </p>
                  </div>
                  <button
                    type="button"
                    @click="accountSubView = 'pin'"
                    class="px-4 py-2.5 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-primary/90 transition-all flex items-center gap-1.5 cursor-pointer self-start shadow-xs border-0"
                  >
                    <span>{{ hasSupervisorPin ? 'Change PIN' : 'Set 4-Digit PIN' }}</span>
                    <ArrowRight class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- SUBVIEW 2: EDIT IDENTITY & CONTACT (ONLY THIS FORM) -->
            <div v-else-if="accountSubView === 'identity'" class="space-y-6 animate-fade-in">
              <div class="flex items-center justify-between pb-3 border-b border-outline-variant/60">
                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    @click="accountSubView = 'overview'"
                    class="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant transition-colors cursor-pointer"
                    title="Back to Overview"
                  >
                    <ArrowLeft class="w-4 h-4" />
                  </button>
                  <div>
                    <h4 class="text-sm font-bold text-on-surface">{{ $t('settings.personalInfo') }}</h4>
                    <p class="text-xs text-on-surface-variant">Update your account name, telephone number, and email address</p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="accountSubView = 'overview'"
                  class="text-xs text-on-surface-variant hover:text-primary font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span>{{ $t('common.cancel') }}</span>
                </button>
              </div>

              <form @submit.prevent="savePersonalInfo" class="space-y-4 max-w-xl">
                <!-- Full Name -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('users.fullName') }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <User class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      v-model="formInfo.fullName"
                      @input="infoErrors.fullName = undefined"
                      type="text"
                      required
                      placeholder="Enter your full name"
                      class="w-full bg-surface-container border text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface"
                      :class="infoErrors.fullName ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                    />
                  </div>
                  <p v-if="infoErrors.fullName" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                    <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ infoErrors.fullName }}</span>
                  </p>
                </div>

                <!-- Phone Number -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('users.phone') }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <Phone class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      v-model="formInfo.phone"
                      @input="infoErrors.phone = undefined"
                      type="text"
                      required
                      placeholder="e.g. 255711111111"
                      class="w-full bg-surface-container border text-sm font-mono rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface"
                      :class="infoErrors.phone ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                    />
                  </div>
                  <p v-if="infoErrors.phone" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                    <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ infoErrors.phone }}</span>
                  </p>
                </div>

                <!-- Email Address (Optional) -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('users.email') }} <span class="text-on-surface-variant/60 font-normal lowercase">({{ $t('customers.optional') }})</span>
                  </label>
                  <div class="relative flex items-center">
                    <Mail class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      v-model="formInfo.email"
                      @input="infoErrors.email = undefined"
                      type="email"
                      placeholder="user@dukapro.co.tz"
                      class="w-full bg-surface-container border text-sm font-semibold rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface"
                      :class="infoErrors.email ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                    />
                  </div>
                  <p v-if="infoErrors.email" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                    <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ infoErrors.email }}</span>
                  </p>
                </div>

                <!-- Role (Read-only) -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('users.role') }}
                  </label>
                  <input 
                    :value="userRole || 'USER'"
                    type="text"
                    disabled
                    class="w-full bg-surface-container-high/60 border border-outline-variant/40 rounded-lg px-3.5 py-2.5 text-sm font-bold text-on-surface-variant cursor-not-allowed uppercase font-mono"
                  />
                </div>

                <div class="pt-4 flex items-center gap-3">
                  <button 
                    type="submit"
                    :disabled="isSavingInfo"
                    class="px-6 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 border-0"
                  >
                    <Loader2 v-if="isSavingInfo" class="w-4 h-4 animate-spin" />
                    <Save v-else class="w-4 h-4" />
                    <span>{{ isSavingInfo ? $t('common.loading') : $t('settings.savePersonalDetails') }}</span>
                  </button>

                  <button
                    type="button"
                    @click="accountSubView = 'overview'"
                    class="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-bold text-xs rounded-lg transition-all cursor-pointer border border-outline-variant/60"
                  >
                    {{ $t('common.cancel') }}
                  </button>
                </div>
              </form>
            </div>

            <!-- SUBVIEW 3: CHANGE PASSWORD (ONLY THIS FORM) -->
            <div v-else-if="accountSubView === 'password'" class="space-y-6 animate-fade-in">
              <div class="flex items-center justify-between pb-3 border-b border-outline-variant/60">
                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    @click="accountSubView = 'overview'"
                    class="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant transition-colors cursor-pointer"
                    title="Back to Overview"
                  >
                    <ArrowLeft class="w-4 h-4" />
                  </button>
                  <div>
                    <h4 class="text-sm font-bold text-on-surface">{{ $t('settings.changePassword') }}</h4>
                    <p class="text-xs text-on-surface-variant">Update your security credentials independently</p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="accountSubView = 'overview'"
                  class="text-xs text-on-surface-variant hover:text-primary font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span>{{ $t('common.cancel') }}</span>
                </button>
              </div>

              <form @submit.prevent="updatePassword" class="space-y-4 max-w-xl">
                <!-- Current / Old Password -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.currentPassword') }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <Lock class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      v-model="passwordForm.oldPassword"
                      @input="passwordErrors.oldPassword = undefined"
                      :type="showOldPass ? 'text' : 'password'"
                      placeholder="Enter your current password"
                      class="w-full bg-surface-container border text-sm font-mono rounded-lg pl-10 pr-11 py-2.5 outline-none focus:border-primary text-on-surface"
                      :class="passwordErrors.oldPassword ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                    />
                    <button 
                      type="button"
                      @click="showOldPass = !showOldPass"
                      class="absolute right-3 p-1.5 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                    >
                      <EyeOff v-if="showOldPass" class="w-4 h-4" />
                      <Eye v-else class="w-4 h-4" />
                    </button>
                  </div>
                  <p v-if="passwordErrors.oldPassword" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                    <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ passwordErrors.oldPassword }}</span>
                  </p>
                </div>

                <!-- New Password -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.newPassword') }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <KeyRound class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      v-model="passwordForm.newPassword"
                      @input="passwordErrors.newPassword = undefined"
                      :type="showNewPass ? 'text' : 'password'"
                      placeholder="Minimum 6 characters"
                      class="w-full bg-surface-container border text-sm font-mono rounded-lg pl-10 pr-11 py-2.5 outline-none focus:border-primary text-on-surface"
                      :class="passwordErrors.newPassword ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                    />
                    <button 
                      type="button"
                      @click="showNewPass = !showNewPass"
                      class="absolute right-3 p-1.5 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                    >
                      <EyeOff v-if="showNewPass" class="w-4 h-4" />
                      <Eye v-else class="w-4 h-4" />
                    </button>
                  </div>
                  <p v-if="passwordErrors.newPassword" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                    <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ passwordErrors.newPassword }}</span>
                  </p>
                </div>

                <!-- Confirm New Password -->
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                    {{ $t('settings.confirmPassword') }} <span class="text-error">*</span>
                  </label>
                  <div class="relative flex items-center">
                    <KeyRound class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                    <input 
                      v-model="passwordForm.confirmPassword"
                      @input="passwordErrors.confirmPassword = undefined"
                      :type="showConfirmPass ? 'text' : 'password'"
                      placeholder="Re-type new password"
                      class="w-full bg-surface-container border text-sm font-mono rounded-lg pl-10 pr-11 py-2.5 outline-none focus:border-primary text-on-surface"
                      :class="passwordErrors.confirmPassword ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                    />
                    <button 
                      type="button"
                      @click="showConfirmPass = !showConfirmPass"
                      class="absolute right-3 p-1.5 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                    >
                      <EyeOff v-if="showConfirmPass" class="w-4 h-4" />
                      <Eye v-else class="w-4 h-4" />
                    </button>
                  </div>
                  <p v-if="passwordErrors.confirmPassword" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                    <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ passwordErrors.confirmPassword }}</span>
                  </p>
                </div>

                <!-- Password Validation Rules Indicator -->
                <div class="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/60 space-y-2 text-xs">
                  <div class="font-mono font-bold text-on-surface-variant uppercase text-[10px] tracking-wider">
                    {{ $t('settings.passwordRequirementsTitle') }}
                  </div>
                  <div class="flex items-center gap-2" :class="hasMinLength ? 'text-emerald-700 font-bold' : 'text-on-surface-variant'">
                    <CheckCircle2 v-if="hasMinLength" class="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                    <AlertCircle v-else class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ $t('settings.passwordMinLength') }}</span>
                  </div>
                  <div class="flex items-center gap-2" :class="hasUpperLower ? 'text-emerald-700 font-bold' : 'text-on-surface-variant'">
                    <CheckCircle2 v-if="hasUpperLower" class="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                    <AlertCircle v-else class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ $t('settings.passwordLettersCase') }}</span>
                  </div>
                  <div class="flex items-center gap-2" :class="hasDigitSpecial ? 'text-emerald-700 font-bold' : 'text-on-surface-variant'">
                    <CheckCircle2 v-if="hasDigitSpecial" class="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                    <AlertCircle v-else class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ $t('settings.passwordNumberAndSymbol') }}</span>
                  </div>
                  <div class="flex items-center gap-2" :class="passwordsMatch ? 'text-emerald-700 font-bold' : 'text-on-surface-variant'">
                    <CheckCircle2 v-if="passwordsMatch" class="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                    <AlertCircle v-else class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ $t('settings.passwordsMatch') }}</span>
                  </div>
                </div>

                <!-- Cloudflare Turnstile Bot Defense -->
                <div class="py-1">
                  <TurnstileWidget 
                    ref="settingsTurnstileRef"
                    action="change_password"
                    @success="token => changePassTurnstileToken = token"
                  />
                </div>

                <div class="pt-4 flex items-center gap-3">
                  <button 
                    type="submit"
                    :disabled="isUpdatingPassword || !isPasswordFormValid"
                    class="px-6 py-2.5 bg-error text-on-error font-bold text-xs rounded-lg hover:bg-error/90 transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 border-0 text-white"
                  >
                    <Loader2 v-if="isUpdatingPassword" class="w-4 h-4 animate-spin" />
                    <KeyRound v-else class="w-4 h-4" />
                    <span>{{ isUpdatingPassword ? $t('common.loading') : $t('settings.updatePassword') }}</span>
                  </button>

                  <button
                    type="button"
                    @click="accountSubView = 'overview'"
                    class="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-bold text-xs rounded-lg transition-all cursor-pointer border border-outline-variant/60"
                  >
                    {{ $t('common.cancel') }}
                  </button>
                </div>
              </form>
            </div>

            <!-- SUBVIEW 4: TWO-FACTOR AUTHENTICATION (2FA) -->
            <div v-else-if="accountSubView === 'two-factor'" class="space-y-6 animate-fade-in">
              <div class="flex items-center justify-between pb-3 border-b border-outline-variant/60">
                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    @click="accountSubView = 'overview'"
                    class="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant transition-colors cursor-pointer"
                    title="Back to Overview"
                  >
                    <ArrowLeft class="w-4 h-4" />
                  </button>
                  <div>
                    <h4 class="text-sm font-bold text-on-surface">Two-Factor Authentication (2FA)</h4>
                    <p class="text-xs text-on-surface-variant">Protect your account and financial data with Google Authenticator</p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="accountSubView = 'overview'"
                  class="text-xs text-on-surface-variant hover:text-primary font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <span>{{ $t('common.cancel') }}</span>
                </button>
              </div>

              <!-- Status Banner -->
              <div 
                class="p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                :class="twoFactorEnabled ? 'bg-emerald-500/10 border-emerald-500/30' : (twoFactorRemindAt ? 'bg-amber-500/10 border-amber-500/30' : 'bg-surface-container-low border-outline-variant')"
              >
                <div class="flex items-start gap-3.5">
                  <div 
                    class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    :class="twoFactorEnabled ? 'bg-emerald-500/20 text-emerald-600' : (twoFactorRemindAt ? 'bg-amber-500/20 text-amber-600' : 'bg-primary-container/30 text-primary')"
                  >
                    <ShieldCheck v-if="twoFactorEnabled" class="w-5 h-5 stroke-[2.5px]" />
                    <Clock v-else-if="twoFactorRemindAt" class="w-5 h-5 stroke-[2.5px]" />
                    <ShieldAlert v-else class="w-5 h-5 stroke-[2.5px]" />
                  </div>
                  <div class="space-y-1">
                    <div class="flex items-center gap-2">
                      <h5 class="text-sm font-black text-on-surface">
                        {{ twoFactorEnabled ? '2FA Protection is Active' : (twoFactorRemindAt ? '2FA Reminder Scheduled' : '2FA is Not Configured') }}
                      </h5>
                      <span 
                        class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                        :class="twoFactorEnabled ? 'bg-emerald-500/20 text-emerald-700' : (twoFactorRemindAt ? 'bg-amber-500/20 text-amber-700' : 'bg-surface-container-high text-on-surface-variant')"
                      >
                        {{ twoFactorEnabled ? 'PROTECTED' : (twoFactorRemindAt ? 'PENDING' : 'OPTIONAL') }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant">
                      <span v-if="twoFactorEnabled">Your account requires a 6-digit TOTP code from Google Authenticator on every sign-in.</span>
                      <span v-else-if="twoFactorRemindAt">You scheduled a reminder for <strong>{{ formatReminderDate(twoFactorRemindAt) }}</strong>. High-priority notification and email will trigger.</span>
                      <span v-else>Two-Factor Authentication is optional. You can enable it now or schedule a reminder.</span>
                    </p>
                  </div>
                </div>

                <div v-if="twoFactorEnabled">
                  <button 
                    type="button" 
                    @click="showDisable2FaModal = true"
                    class="px-4 py-2 bg-error-container/20 hover:bg-error-container/40 border border-error/30 text-error text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Lock class="w-3.5 h-3.5" />
                    <span>Disable 2FA</span>
                  </button>
                </div>
              </div>

              <!-- When NOT enabled: Setup and Remind Sections -->
              <div v-if="!twoFactorEnabled" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <!-- SETUP GOOGLE AUTHENTICATOR -->
                <div class="p-6 bg-surface-container-low border border-outline-variant rounded-2xl space-y-4">
                  <div class="flex items-center gap-2.5 pb-2 border-b border-outline-variant/60">
                    <KeyRound class="w-4 h-4 text-primary" />
                    <h5 class="text-sm font-bold text-on-surface">Enable Google Authenticator</h5>
                  </div>

                  <div v-if="twoFactorLoading" class="py-8 flex flex-col items-center justify-center gap-2">
                    <Loader2 class="w-6 h-6 text-primary animate-spin" />
                    <span class="text-xs text-on-surface-variant">Generating setup keys...</span>
                  </div>

                  <div v-else class="space-y-4 text-xs text-on-surface-variant">
                    <p>1. Scan the QR code below in <strong>Google Authenticator</strong>:</p>
                    <div class="flex justify-center p-3 bg-white rounded-xl border border-outline-variant/50 shadow-inner w-fit mx-auto">
                      <img v-if="twoFactorQrCodeUrl" :src="twoFactorQrCodeUrl" alt="2FA QR Code" class="w-40 h-40" />
                      <div v-else class="w-40 h-40 flex items-center justify-center text-slate-400">Loading QR...</div>
                    </div>

                    <div class="bg-surface-container p-2.5 rounded-lg border border-outline-variant/50 flex justify-between items-center">
                      <div class="min-w-0 pr-2">
                        <span class="text-[10px] uppercase font-bold text-on-surface-variant block">Manual Key</span>
                        <span class="font-mono text-xs font-bold text-on-surface select-all truncate block">{{ twoFactorSecret }}</span>
                      </div>
                      <button 
                        type="button" 
                        @click="copyTwoFactorKey" 
                        class="text-primary font-bold hover:underline shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        <Copy class="w-3.5 h-3.5" />
                        <span>{{ twoFactorCopied ? 'Copied' : 'Copy' }}</span>
                      </button>
                    </div>

                    <form @submit.prevent="enable2Fa" class="space-y-3 pt-1">
                      <label class="block text-xs font-bold text-on-surface">2. Enter the 6-digit code to activate:</label>
                      <input 
                        v-model="twoFactorVerifyCode"
                        type="text"
                        maxlength="6"
                        placeholder="000000"
                        class="w-full bg-surface-container border border-outline-variant text-center font-mono text-lg tracking-widest rounded-lg py-2 text-on-surface outline-none focus:border-primary"
                        required
                      />

                      <div v-if="twoFactorError" class="p-2 bg-error-container text-on-error-container rounded-lg text-xs font-semibold">
                        {{ twoFactorError }}
                      </div>

                      <button 
                        type="submit"
                        :disabled="isActivating2FA || twoFactorVerifyCode.length < 6"
                        class="w-full py-2.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Loader2 v-if="isActivating2FA" class="w-4 h-4 animate-spin" />
                        <span>Verify & Activate 2FA</span>
                      </button>
                    </form>
                  </div>
                </div>

                <!-- REMIND ME LATER -->
                <div class="p-6 bg-surface-container-low border border-outline-variant rounded-2xl flex flex-col justify-between space-y-4">
                  <div class="space-y-3">
                    <div class="flex items-center gap-2.5 pb-2 border-b border-outline-variant/60">
                      <Clock class="w-4 h-4 text-amber-600" />
                      <h5 class="text-sm font-bold text-on-surface">Postpone & Remind Me Later</h5>
                    </div>

                    <p class="text-xs text-on-surface-variant leading-relaxed">
                      If you do not wish to enable 2FA right now, you can schedule a reminder. When the reminder triggers:
                    </p>

                    <div class="bg-surface-container p-3.5 rounded-xl border border-outline-variant/50 space-y-2 text-xs text-on-surface-variant">
                      <div class="flex items-center gap-2 text-on-surface font-semibold">
                        <CheckCircle2 class="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>A HIGH-priority in-app notification will be added to your account</span>
                      </div>
                      <div class="flex items-center gap-2 text-on-surface font-semibold">
                        <CheckCircle2 class="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>A security alert email will be sent to your registered address</span>
                      </div>
                    </div>

                    <label class="block text-xs font-bold text-on-surface pt-1">Select reminder timeframe:</label>
                    <div class="grid grid-cols-3 gap-2">
                      <button 
                        type="button" 
                        @click="reminderDays = 7"
                        class="py-2.5 px-2 rounded-lg border text-xs font-bold transition-all cursor-pointer text-center"
                        :class="reminderDays === 7 ? 'bg-primary text-on-primary border-primary shadow-xs' : 'bg-surface-container border-outline-variant text-on-surface'"
                      >
                        7 Days
                      </button>
                      <button 
                        type="button" 
                        @click="reminderDays = 14"
                        class="py-2.5 px-2 rounded-lg border text-xs font-bold transition-all cursor-pointer text-center"
                        :class="reminderDays === 14 ? 'bg-primary text-on-primary border-primary shadow-xs' : 'bg-surface-container border-outline-variant text-on-surface'"
                      >
                        14 Days
                      </button>
                      <button 
                        type="button" 
                        @click="reminderDays = 30"
                        class="py-2.5 px-2 rounded-lg border text-xs font-bold transition-all cursor-pointer text-center"
                        :class="reminderDays === 30 ? 'bg-primary text-on-primary border-primary shadow-xs' : 'bg-surface-container border-outline-variant text-on-surface'"
                      >
                        30 Days
                      </button>
                    </div>
                  </div>

                  <button 
                    type="button" 
                    @click="schedule2FaReminder"
                    :disabled="isSchedulingReminder"
                    class="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Loader2 v-if="isSchedulingReminder" class="w-4 h-4 animate-spin" />
                    <Clock v-else class="w-4 h-4" />
                    <span>Set Reminder & Notify Me</span>
                  </button>
                </div>
              </div>

              <!-- Disable 2FA Modal -->
              <Modal 
                :isOpen="showDisable2FaModal" 
                title="Disable Two-Factor Authentication" 
                :onClose="() => showDisable2FaModal = false"
                maxWidth="max-w-md"
              >
                <div class="space-y-4">
                  <p class="text-xs text-error font-medium leading-relaxed">
                    Warning: Disabling 2FA leaves your store account protected by password only.
                  </p>
                  <div class="space-y-1.5">
                    <label class="text-xs font-mono font-bold uppercase text-on-surface-variant">Confirm Password</label>
                    <input 
                      v-model="disable2FaPassword"
                      type="password"
                      placeholder="Enter your account password"
                      class="w-full bg-surface-container border border-outline-variant rounded-lg p-2.5 text-sm text-on-surface outline-none focus:border-error font-mono"
                    />
                  </div>
                  <div v-if="disable2FaError" class="p-2 bg-error-container text-on-error-container rounded-lg text-xs font-semibold">
                    {{ disable2FaError }}
                  </div>
                </div>
                <template #footer>
                  <button 
                    type="button" 
                    @click="showDisable2FaModal = false" 
                    class="flex-1 py-2.5 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-lg border border-outline-variant bg-transparent cursor-pointer"
                  >
                    {{ $t('common.cancel') }}
                  </button>
                  <button 
                    type="button" 
                    @click="disable2Fa" 
                    :disabled="isDisabling2FA || !disable2FaPassword"
                    class="flex-1 py-2.5 bg-error text-white font-bold text-xs rounded-lg hover:bg-error/90 cursor-pointer border-0 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Loader2 v-if="isDisabling2FA" class="w-4 h-4 animate-spin" />
                    <span>Disable 2FA</span>
                  </button>
                </template>
              </Modal>
            </div>

            <!-- SUBVIEW 5: SUPERVISOR PIN CONFIGURATION -->
            <div v-else-if="accountSubView === 'pin'" class="space-y-6 animate-fade-in">
              <div class="flex items-center justify-between pb-3 border-b border-outline-variant/60">
                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    @click="accountSubView = 'overview'"
                    class="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant transition-colors cursor-pointer border-0"
                    title="Back to Overview"
                  >
                    <ArrowLeft class="w-4 h-4" />
                  </button>
                  <div>
                    <h4 class="text-sm font-bold text-on-surface">Supervisor POS Authorization PIN</h4>
                    <p class="text-xs text-on-surface-variant">Set or update your 4-digit PIN for quick till overrides and checkout discount authorizations</p>
                  </div>
                </div>
                <button
                  type="button"
                  @click="accountSubView = 'overview'"
                  class="text-xs text-on-surface-variant hover:text-primary font-semibold flex items-center gap-1 cursor-pointer bg-transparent border-0"
                >
                  <span>{{ $t('common.cancel') }}</span>
                </button>
              </div>

              <div class="max-w-md space-y-6">
                <!-- Info Banner -->
                <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-start gap-3">
                  <div class="w-8 h-8 rounded-lg bg-primary-container/30 text-primary flex items-center justify-center shrink-0">
                    <KeyRound class="w-4 h-4" />
                  </div>
                  <div class="text-xs text-on-surface-variant leading-relaxed">
                    <span class="font-bold text-on-surface block">Fast Touchscreen Clearance</span>
                    When cashiers give discounts exceeding their allowed percentage limit, they can prompt for your 4-digit supervisor PIN right at the till counter for instant approval.
                  </div>
                </div>

                <!-- PIN Form -->
                <form @submit.prevent="saveSupervisorPin" class="space-y-4">
                  <div class="space-y-1.5">
                    <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                      New 4-Digit PIN <span class="text-error">*</span>
                    </label>
                    <div class="relative flex items-center">
                      <KeyRound class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                      <input 
                        v-model="pinForm.pin"
                        @input="pinErrors.pin = undefined"
                        type="password"
                        maxlength="4"
                        inputmode="numeric"
                        pattern="[0-9]*"
                        required
                        placeholder="••••"
                        class="w-full bg-surface-container border text-lg font-mono tracking-widest font-black rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface"
                        :class="pinErrors.pin ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                      />
                    </div>
                    <p v-if="pinErrors.pin" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                      <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                      <span>{{ pinErrors.pin }}</span>
                    </p>
                  </div>

                  <div class="space-y-1.5">
                    <label class="block text-xs font-mono font-bold uppercase tracking-wider text-on-surface-variant">
                      Confirm 4-Digit PIN <span class="text-error">*</span>
                    </label>
                    <div class="relative flex items-center">
                      <KeyRound class="w-4 h-4 text-on-surface-variant absolute left-3.5 pointer-events-none" />
                      <input 
                        v-model="pinForm.confirmPin"
                        @input="pinErrors.confirmPin = undefined"
                        type="password"
                        maxlength="4"
                        inputmode="numeric"
                        pattern="[0-9]*"
                        required
                        placeholder="••••"
                        class="w-full bg-surface-container border text-lg font-mono tracking-widest font-black rounded-lg pl-10 pr-3.5 py-2.5 outline-none focus:border-primary text-on-surface"
                        :class="pinErrors.confirmPin ? 'border-error text-error bg-error-container/10' : 'border-outline-variant'"
                      />
                    </div>
                    <p v-if="pinErrors.confirmPin" class="text-xs font-semibold text-error mt-1 flex items-center gap-1">
                      <AlertCircle class="w-3.5 h-3.5 shrink-0" />
                      <span>{{ pinErrors.confirmPin }}</span>
                    </p>
                  </div>

                  <div class="pt-4 flex items-center gap-3">
                    <button 
                      type="submit"
                      :disabled="isSavingPin || !pinForm.pin || pinForm.pin.length !== 4"
                      class="px-5 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 border-0"
                    >
                      <Loader2 v-if="isSavingPin" class="w-4 h-4 animate-spin" />
                      <Save v-else class="w-4 h-4" />
                      <span>{{ isSavingPin ? $t('common.loading') : (hasSupervisorPin ? 'Update PIN' : 'Save PIN') }}</span>
                    </button>

                    <button
                      type="button"
                      @click="accountSubView = 'overview'"
                      class="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-bold text-xs rounded-lg transition-all cursor-pointer border border-outline-variant/60"
                    >
                      {{ $t('common.cancel') }}
                    </button>
                  </div>
                </form>
              </div>
            </div>

          </div>

          <!-- SECTION 6: APP UPDATES (ELECTRON ONLY) -->
          <div v-else-if="activeSection === 'updates'" class="space-y-6">
            <!-- App Version Overview Card -->
            <div class="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-2xl bg-primary-container/30 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Laptop class="w-7 h-7" />
                </div>
                <div>
                  <h4 class="text-base font-black text-on-surface flex items-center gap-2">
                    <span>Jenga POS Desktop</span>
                    <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">Electron</span>
                  </h4>
                  <p class="text-xs text-on-surface-variant font-mono mt-0.5">
                    {{ $t('updater.currentVersion') }}: <span class="font-bold text-on-surface">v{{ appVersion }}</span>
                  </p>
                </div>
              </div>

              <!-- Manual Check for Updates Button -->
              <button 
                type="button"
                @click="checkForUpdatesManual"
                :disabled="isCheckingUpdates || updateInfo.status === 'downloading'"
                class="px-5 py-2.5 rounded-xl text-xs font-bold bg-surface-container border border-outline-variant hover:bg-surface-container-high active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw class="w-3.5 h-3.5 text-primary" :class="isCheckingUpdates ? 'animate-spin' : ''" />
                <span>{{ isCheckingUpdates ? $t('updater.checking') : $t('updater.checkNow') }}</span>
              </button>
            </div>

            <!-- Status Details Card -->
            <div class="bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-6 shadow-xs space-y-4">
              <h4 class="text-xs font-bold font-mono uppercase tracking-wider text-on-surface-variant">Update Status</h4>

              <!-- Downloaded / Ready to apply -->
              <div v-if="updateInfo.status === 'downloaded'" class="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div class="flex items-center gap-3.5">
                  <div class="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Sparkles class="w-5 h-5" />
                  </div>
                  <div>
                    <h5 class="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                      {{ $t('updater.updateReady', { version: updateInfo.latestVersion || '' }) }}
                    </h5>
                    <p class="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                      The update is downloaded and ready to install. Restart Jenga to complete.
                    </p>
                  </div>
                </div>

                <button 
                  type="button"
                  @click="restartAndInstallFromSettings"
                  class="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
                >
                  <RefreshCw class="w-3.5 h-3.5" />
                  <span>{{ $t('updater.restartToUpdate') }}</span>
                </button>
              </div>

              <!-- Downloading Progress -->
              <div v-else-if="updateInfo.status === 'downloading'" class="p-5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-3">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-blue-900 dark:text-blue-100 flex items-center gap-2">
                    <ArrowDownCircle class="w-4 h-4 text-blue-600 animate-bounce" />
                    {{ $t('updater.downloading', { percent: updateInfo.downloadProgress || 0 }) }}
                  </span>
                  <span class="font-mono text-[11px] text-blue-700 dark:text-blue-300">
                    {{ Math.round((updateInfo.downloadedBytes || 0) / (1024 * 1024)) }} MB / {{ Math.round((updateInfo.totalBytes || 0) / (1024 * 1024)) }} MB
                  </span>
                </div>
                <div class="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-2 overflow-hidden">
                  <div 
                    class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    :style="{ width: `${updateInfo.downloadProgress || 0}%` }"
                  ></div>
                </div>
              </div>

              <!-- Error State -->
              <div v-else-if="updateInfo.status === 'error'" class="p-4 rounded-xl bg-error-container/20 border border-error/20 flex items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                  <AlertCircle class="w-5 h-5 text-error shrink-0" />
                  <div>
                    <span class="text-xs font-bold text-error block">{{ $t('updater.updateFailed') }}</span>
                    <span class="text-[11px] text-on-surface-variant">{{ updateInfo.error }}</span>
                  </div>
                </div>
                <button 
                  type="button"
                  @click="checkForUpdatesManual"
                  class="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-error text-white hover:bg-error/90 cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>

              <!-- Up to Date -->
              <div v-else class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center gap-3 text-xs text-on-surface-variant">
                <CheckCircle2 class="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{{ $t('updater.upToDate') }}</span>
              </div>
            </div>
          </div>

          <!-- Form actions footer -->
          <div v-if="activeSection !== 'hardware' && activeSection !== 'account' && activeSection !== 'updates' && activeSection !== 'maker-checker' && activeSection !== 'discounts'" class="flex justify-end gap-3.5 pt-6 border-t border-outline-variant mt-2">
            <button 
              type="button"
              @click="handleSave"
              :disabled="!isOwnerOrAdmin || isSavingCurrent"
              class="px-6 py-3 bg-primary hover:bg-opacity-95 text-on-primary font-bold text-sm rounded-lg shadow-sm shadow-primary/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border-0 disabled:opacity-50"
            >
              <Loader2 v-if="isSavingCurrent" class="w-4 h-4 animate-spin" />
              <CheckCircle v-else class="w-4 h-4" />
              <span>
                {{ profileTab === 'branch' ? ($t('settings.saveBranchChanges') || 'Save Branch Changes') : ($t('settings.saveStoreChanges') || 'Save Store Changes') }}
              </span>
            </button>
          </div>

        </div>
      </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAppTour } from '../composables/useAppTour';
import { api } from '../services/api';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import { useBarcodeScanner, playPOSSound } from '../composables/useBarcodeScanner';
import { showToast } from '../services/toastService';
import { t } from '../i18n';
import LanguageSelector from '../components/common/LanguageSelector.vue';
import Modal from '../components/common/Modal.vue';
import MakerCheckerRequestDetailsModal from '../components/settings/MakerCheckerRequestDetailsModal.vue';
import TurnstileWidget from '../components/common/TurnstileWidget.vue';
import MoneyInput from '../components/common/MoneyInput.vue';
import QRCode from 'qrcode';
import { 
  Sliders, 
  Store, 
  Landmark, 
  Calculator, 
  CheckCircle, 
  CheckCircle2, 
  QrCode, 
  Volume2, 
  VolumeX, 
  Activity, 
  Phone, 
  Mail, 
  MapPin, 
  Coins, 
  Globe, 
  Info, 
  FileText,
  User,
  Lock,
  UserCog,
  ArrowRight,
  ArrowLeft,
  Building2,
  Save,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Copy,
  RefreshCw,
  Sparkles,
  ArrowDownCircle,
  Laptop,
  ShoppingCart,
  RotateCcw,
  ExternalLink,
  X,
  Bell,
  BellRing,
  Tag,
  Percent,
  Plus,
  Trash2,
  Truck
} from 'lucide-vue-next';
import { makerCheckerService } from '../services/makerCheckerService';
import { branchPricingService } from '../services/branchPricingService';
import { desktopNotificationService } from '../services/desktopNotificationService';
import { isElectron } from '../services/offlineSalesService';
import { useNotificationViewModel } from '../viewmodels/useNotificationViewModel';
import type { StoreApprovalPolicy, MakerCheckerRequest, MakerCheckerRequestDetails, MakerCheckerAction, UserRole, StoreBranchResponse, BranchDiscountRule } from '../models/types';

const router = useRouter();
const route = useRoute();
const { isStoreAdminOrManager, startTour, checkAndAutoStart } = useAppTour();
const vm = useAppViewModel();
const { userRole, userId, activeBranchId, activeBranchName } = vm;

const isElectronApp = ref(typeof window !== 'undefined' && (window as any).ipcRenderer !== undefined);
const activeSection = ref<'profile' | 'maker-checker' | 'discounts' | 'hardware' | 'account' | 'updates'>('profile');
const makerCheckerTab = ref<'policies' | 'pending'>('policies');
const profileTab = ref<'branch' | 'store'>('branch');
const appVersion = ref(typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.6.0');

// Permission Controls
const isOwnerOrAdmin = computed(() => userRole.value === 'ADMIN' || userRole.value === 'SUPER_ADMIN');
const canViewMakerChecker = computed(() => isOwnerOrAdmin.value || vm.hasPermission('maker_checker:view'));
const canApproveMakerChecker = computed(() => isOwnerOrAdmin.value || vm.hasPermission('maker_checker:approve'));
const canManagePolicies = computed(() => isOwnerOrAdmin.value || vm.hasPermission('maker_checker:manage_policies'));
const canAccessMakerChecker = computed(() => canViewMakerChecker.value || canApproveMakerChecker.value || canManagePolicies.value);

const syncSectionFromRoute = () => {
  const sec = route.query.section as string;
  if (sec && ['profile', 'maker-checker', 'discounts', 'hardware', 'account', 'updates'].includes(sec)) {
    if (sec === 'maker-checker' && !canAccessMakerChecker.value) {
      activeSection.value = 'profile';
    } else {
      activeSection.value = sec as any;
    }
  }
  const tab = route.query.tab as string;
  if (activeSection.value === 'profile' && (tab === 'branch' || tab === 'store')) {
    profileTab.value = tab;
  } else if (tab === 'pending' || tab === 'policies') {
    if (tab === 'policies' && !canManagePolicies.value) {
      makerCheckerTab.value = 'pending';
    } else {
      makerCheckerTab.value = tab;
    }
  } else if (!canManagePolicies.value) {
    makerCheckerTab.value = 'pending';
  }
};

watch(() => [route.query.section, route.query.tab], () => {
  syncSectionFromRoute();
}, { immediate: true });

watch(profileTab, (newTab) => {
  if (activeSection.value === 'profile' && route.query.tab !== newTab) {
    router.replace({ query: { ...route.query, tab: newTab } });
  }
});

// Desktop & OS Notifications
const notifVm = useNotificationViewModel();
const isDesktopApp = computed(() => isElectron());
const desktopPermState = ref(desktopNotificationService.getPermissionState());

const requestDesktopNotifications = async () => {
  const granted = await desktopNotificationService.requestPermission();
  desktopPermState.value = desktopNotificationService.getPermissionState();
  if (granted) {
    showToast('Desktop notifications enabled successfully!', 'success');
  } else {
    showToast('Desktop notifications were not enabled.', 'error');
  }
};

const sendTestDesktopNotification = () => {
  desktopNotificationService.showNotification({
    title: 'DukaPro Test Notification',
    message: 'Desktop notifications and badges are functioning properly on your system!',
    actionUrl: '/settings'
  });
  desktopNotificationService.updateBadge(1);
  setTimeout(() => {
    desktopNotificationService.updateBadge(notifVm.unreadCount.value);
  }, 5000);
  showToast('Test notification dispatched!', 'success');
};

// Desktop Updates state
const updateInfo = ref<{
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error';
  currentVersion: string;
  latestVersion?: string;
  downloadProgress?: number;
  downloadSpeed?: number;
  downloadedBytes?: number;
  totalBytes?: number;
  releaseNotes?: string;
  error?: string;
}>({
  status: 'idle',
  currentVersion: '2.6.0',
});
const isCheckingUpdates = ref(false);

const onUpdateStatusChanged = (_: any, data: any) => {
  if (data) {
    updateInfo.value = { ...updateInfo.value, ...data };
  }
};

const checkForUpdatesManual = async () => {
  if (!isElectronApp.value) return;
  isCheckingUpdates.value = true;
  try {
    const status = await (window as any).ipcRenderer.invoke('updater:check-for-updates');
    if (status) {
      updateInfo.value = { ...updateInfo.value, ...status };
      if (status.status === 'idle') {
        showToast(t('updater.upToDate'), 'info');
      }
    }
  } catch (err: any) {
    console.error('Failed to check for updates:', err);
    showToast(err?.message || 'Failed to check for updates', 'error');
  } finally {
    isCheckingUpdates.value = false;
  }
};

const restartAndInstallFromSettings = async () => {
  if (!isElectronApp.value) return;
  try {
    const res = await (window as any).ipcRenderer.invoke('updater:restart-and-install');
    if (res && res.success && res.message) {
      showToast(res.message, 'info');
    }
  } catch (err: any) {
    console.error('Failed to restart for update:', err);
    showToast(err?.message || 'Failed to restart for update', 'error');
  }
};

const accountSubView = ref<'overview' | 'identity' | 'password' | 'two-factor' | 'pin'>('overview');

// 2FA Reactive States
const twoFactorEnabled = ref(false);
const twoFactorRemindAt = ref<string | null>(null);
const twoFactorLoading = ref(false);
const twoFactorSecret = ref('');
const twoFactorOtpAuthUri = ref('');
const twoFactorQrCodeUrl = ref('');
const twoFactorVerifyCode = ref('');
const twoFactorError = ref('');
const twoFactorCopied = ref(false);
const isActivating2FA = ref(false);
const reminderDays = ref(7);
const isSchedulingReminder = ref(false);
const showDisable2FaModal = ref(false);
const disable2FaPassword = ref('');
const disable2FaError = ref('');
const isDisabling2FA = ref(false);

const userName = computed(() => {
  return localStorage.getItem('cashierName') || 'Store Administrator';
});

const currentStoreId = computed(() => {
  return localStorage.getItem('storeId');
});

const userInitials = computed(() => {
  const name = (formInfo.value.fullName || userName.value).trim();
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
});

// Account & Profile Form States
const formInfo = ref({
  fullName: localStorage.getItem('cashierName') || '',
  phone: '',
  email: ''
});

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

const showOldPass = ref(false);
const showNewPass = ref(false);
const showConfirmPass = ref(false);

const infoErrors = ref<{
  fullName?: string;
  phone?: string;
  email?: string;
}>({});

const passwordErrors = ref<{
  oldPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}>({});

const isSavingInfo = ref(false);
const isUpdatingPassword = ref(false);
const currentBranchName = ref('Main Store');
const settingsTurnstileRef = ref<any>(null);
const changePassTurnstileToken = ref('');

const passwordsMatch = computed(() => {
  if (!passwordForm.value.newPassword || !passwordForm.value.confirmPassword) return false;
  return passwordForm.value.newPassword === passwordForm.value.confirmPassword;
});

const hasMinLength = computed(() => passwordForm.value.newPassword.length >= 8);
const hasUpperLower = computed(() => /[A-Z]/.test(passwordForm.value.newPassword) && /[a-z]/.test(passwordForm.value.newPassword));
const hasDigitSpecial = computed(() => /[0-9]/.test(passwordForm.value.newPassword) && /[^a-zA-Z0-9]/.test(passwordForm.value.newPassword));

const isPasswordFormValid = computed(() => {
  return passwordForm.value.oldPassword.trim().length > 0 &&
         hasMinLength.value &&
         hasUpperLower.value &&
         hasDigitSpecial.value &&
         passwordsMatch.value;
});

const fetchUserProfile = async () => {
  const id = userId.value || localStorage.getItem('userId');
  if (!id) return;

  try {
    const userObj = await api.get<any>(`/api/users/${id}`, { suppressToast: true });
    if (userObj) {
      formInfo.value.fullName = userObj.fullName || localStorage.getItem('cashierName') || '';
      formInfo.value.phone = userObj.phone || '';
      formInfo.value.email = userObj.email || '';
      twoFactorEnabled.value = !!userObj.twoFactorEnabled;
      twoFactorRemindAt.value = userObj.twoFactorRemindAt || null;
      hasSupervisorPin.value = !!userObj.hasSupervisorPin;
    }
  } catch (err) {
    console.warn('Could not fetch user profile in settings, using session values:', err);
  }

  const branchId = activeBranchId.value || localStorage.getItem('branchId');
  const storeId = localStorage.getItem('storeId');
  if (branchId && storeId) {
    try {
      const branches = await api.get<any>(`/api/stores/${storeId}/branches`, { suppressToast: true });
      if (Array.isArray(branches)) {
        const found = branches.find((b: any) => b.id === branchId);
        if (found) currentBranchName.value = found.name;
      }
    } catch {
      // fallback
    }
  }
};

const savePersonalInfo = async () => {
  infoErrors.value = {};

  if (!formInfo.value.fullName.trim()) {
    infoErrors.value.fullName = 'Full name is required';
    return;
  }
  if (!formInfo.value.phone.trim()) {
    infoErrors.value.phone = 'Phone number is required';
    return;
  }

  const id = userId.value || localStorage.getItem('userId');
  const storeId = localStorage.getItem('storeId');
  const branchId = activeBranchId.value || localStorage.getItem('branchId');

  if (!id) {
    showToast('User session ID not found.', 'error');
    return;
  }

  isSavingInfo.value = true;
  try {
    const payload = {
      storeId: storeId || undefined,
      branchId: branchId || undefined,
      fullName: formInfo.value.fullName,
      phone: formInfo.value.phone,
      email: formInfo.value.email || undefined,
      role: userRole.value || localStorage.getItem('cashierRole') || 'ADMIN'
    };

    const updated = await api.put<any>(`/api/users/${id}`, payload, { suppressToast: true });
    if (updated) {
      if (updated.fullName) {
        localStorage.setItem('cashierName', updated.fullName);
      }
      showToast('Personal details updated successfully!', 'success');
      accountSubView.value = 'overview';
    }
  } catch (err: any) {
    const serverError = err.message || 'Failed to update personal details.';
    const lower = serverError.toLowerCase();
    if (lower.includes('phone')) {
      infoErrors.value.phone = serverError;
    } else if (lower.includes('email')) {
      infoErrors.value.email = serverError;
    } else if (lower.includes('full name') || lower.includes('name')) {
      infoErrors.value.fullName = serverError;
    } else {
      infoErrors.value.fullName = serverError;
    }
  } finally {
    isSavingInfo.value = false;
  }
};

const updatePassword = async () => {
  passwordErrors.value = {};

  let hasErr = false;
  if (!passwordForm.value.oldPassword.trim()) {
    passwordErrors.value.oldPassword = 'Current (old) password is required';
    hasErr = true;
  }
  if (!passwordForm.value.newPassword) {
    passwordErrors.value.newPassword = 'New password is required';
    hasErr = true;
  } else if (passwordForm.value.newPassword.length < 8) {
    passwordErrors.value.newPassword = 'Password must be at least 8 characters long';
    hasErr = true;
  } else if (!/[A-Z]/.test(passwordForm.value.newPassword)) {
    passwordErrors.value.newPassword = 'Password must contain at least one uppercase letter (A-Z)';
    hasErr = true;
  } else if (!/[a-z]/.test(passwordForm.value.newPassword)) {
    passwordErrors.value.newPassword = 'Password must contain at least one lowercase letter (a-z)';
    hasErr = true;
  } else if (!/[0-9]/.test(passwordForm.value.newPassword)) {
    passwordErrors.value.newPassword = 'Password must contain at least one number (0-9)';
    hasErr = true;
  } else if (!/[^a-zA-Z0-9]/.test(passwordForm.value.newPassword)) {
    passwordErrors.value.newPassword = 'Password must contain at least one special character';
    hasErr = true;
  }
  if (!passwordForm.value.confirmPassword) {
    passwordErrors.value.confirmPassword = 'Please confirm your new password';
    hasErr = true;
  } else if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    passwordErrors.value.confirmPassword = 'Passwords do not match';
    hasErr = true;
  }

  if (hasErr) return;

  const id = userId.value || localStorage.getItem('userId');
  const storeId = localStorage.getItem('storeId');
  const branchId = activeBranchId.value || localStorage.getItem('branchId');

  if (!id) {
    showToast('User session ID not found.', 'error');
    return;
  }

  isUpdatingPassword.value = true;
  try {
    const payload = {
      oldPassword: passwordForm.value.oldPassword,
      newPassword: passwordForm.value.newPassword,
      turnstileToken: changePassTurnstileToken.value
    };

    await api.post('/api/auth/change-password', payload, { suppressToast: true });
    showToast('Account password updated successfully!', 'success');
    passwordForm.value.oldPassword = '';
    passwordForm.value.newPassword = '';
    passwordForm.value.confirmPassword = '';
    settingsTurnstileRef.value?.reset();
    changePassTurnstileToken.value = '';
    accountSubView.value = 'overview';
  } catch (err: any) {
    settingsTurnstileRef.value?.reset();
    changePassTurnstileToken.value = '';

    const serverError = err.message || 'Failed to update account password.';
    const lower = serverError.toLowerCase();
    
    if (lower.includes('current') || lower.includes('old password') || lower.includes('current (old)')) {
      passwordErrors.value.oldPassword = serverError;
    } else {
      passwordErrors.value.newPassword = serverError;
    }
  } finally {
    isUpdatingPassword.value = false;
  }
};

const formatReminderDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

const goToTwoFactorSubView = () => {
  accountSubView.value = 'two-factor';
  if (!twoFactorEnabled.value && !twoFactorSecret.value) {
    init2FaSetup();
  }
};

const init2FaSetup = async () => {
  twoFactorLoading.value = true;
  twoFactorError.value = '';
  twoFactorVerifyCode.value = '';
  twoFactorCopied.value = false;

  try {
    const res = await api.get<any>('/api/auth/2fa/setup', { suppressToast: true });
    twoFactorSecret.value = res.secret;
    twoFactorOtpAuthUri.value = res.otpAuthUri;
    twoFactorQrCodeUrl.value = await QRCode.toDataURL(res.otpAuthUri, {
      width: 200,
      margin: 2,
      color: { dark: '#122131', light: '#FFFFFF' }
    });
  } catch (err: any) {
    twoFactorError.value = err.message || 'Failed to initialize 2FA setup.';
  } finally {
    twoFactorLoading.value = false;
  }
};

const copyTwoFactorKey = async () => {
  try {
    await navigator.clipboard.writeText(twoFactorSecret.value);
    twoFactorCopied.value = true;
    setTimeout(() => { twoFactorCopied.value = false; }, 3000);
  } catch {}
};

const enable2Fa = async () => {
  if (!twoFactorVerifyCode.value || twoFactorVerifyCode.value.length < 6) return;
  isActivating2FA.value = true;
  twoFactorError.value = '';

  try {
    const res = await api.post<any>('/api/auth/2fa/enable', {
      totpCode: twoFactorVerifyCode.value.trim()
    }, { suppressToast: true });

    showToast(res.message || 'Two-Factor Authentication activated successfully!', 'success');
    twoFactorEnabled.value = true;
    twoFactorRemindAt.value = null;
    localStorage.setItem('twoFactorEnabled', 'true');
    localStorage.removeItem('twoFactorRemindAt');
    sessionStorage.removeItem('pending2FaPrompt');
  } catch (err: any) {
    twoFactorError.value = err.message || 'Invalid verification code. Please check Google Authenticator.';
  } finally {
    isActivating2FA.value = false;
  }
};

const schedule2FaReminder = async () => {
  isSchedulingReminder.value = true;
  try {
    const res = await api.post<any>('/api/auth/2fa/remind', {
      days: reminderDays.value
    }, { suppressToast: true });

    showToast(res.message || '2FA reminder scheduled! High-priority notification & email dispatched.', 'success');
    if (res.remindAt) {
      twoFactorRemindAt.value = res.remindAt;
      localStorage.setItem('twoFactorRemindAt', res.remindAt);
    }
    sessionStorage.removeItem('pending2FaPrompt');
  } catch (err: any) {
    showToast(err.message || 'Failed to schedule 2FA reminder.', 'error');
  } finally {
    isSchedulingReminder.value = false;
  }
};

const disable2Fa = async () => {
  if (!disable2FaPassword.value) {
    disable2FaError.value = 'Please enter your password.';
    return;
  }

  isDisabling2FA.value = true;
  disable2FaError.value = '';

  try {
    const res = await api.post<any>('/api/auth/2fa/disable', {
      password: disable2FaPassword.value
    }, { suppressToast: true });

    showToast(res.message || 'Two-Factor Authentication has been disabled.', 'info');
    twoFactorEnabled.value = false;
    showDisable2FaModal.value = false;
    disable2FaPassword.value = '';
    localStorage.setItem('twoFactorEnabled', 'false');
    init2FaSetup();
  } catch (err: any) {
    disable2FaError.value = err.message || 'Incorrect password.';
  } finally {
    isDisabling2FA.value = false;
  }
};

// Hardware Barcode Scanner integration
const { lastScannedBarcode, scanHistory, scanStats } = useBarcodeScanner({
  onScan: (scannedCode) => {
    console.log('[Settings Hardware Test] Scanned code:', scannedCode);
  },
  enableAudioFeedback: true,
});

// Store input states
const storeName = ref('');
const storeTin = ref('');
const storeCurrency = ref<'TZS' | 'USD' | 'EUR'>('TZS');
const storeTimezone = ref('Africa/Dar_es_Salaam');
const storeVatMode = ref<'INCLUSIVE' | 'EXCLUSIVE'>('INCLUSIVE');
const enablePerpetualCogs = ref(true);

// Branch Profile states
const availableBranches = ref<StoreBranchResponse[]>([]);
const selectedBranchId = ref<string>('');
const branchName = ref('');
const branchLocation = ref('');
const branchPhone = ref('');
const branchEmail = ref('');
const branchStatus = ref<'ACTIVE' | 'NOT ACTIVE'>('ACTIVE');
const branchLatitude = ref<number | null>(null);
const branchLongitude = ref<number | null>(null);
const branchCreatedAt = ref('');
const branchUpdatedAt = ref('');

const isSavingBranch = ref(false);
const isSavingStore = ref(false);
const isSavingCurrent = computed(() => isSavingBranch.value || isSavingStore.value);
const currentBranchId = computed(() => vm.activeBranchId.value || localStorage.getItem('branchId') || '');

const populateBranchFields = (branch: StoreBranchResponse) => {
  branchName.value = branch.name || '';
  branchLocation.value = branch.location || '';
  branchPhone.value = branch.phone || '';
  branchEmail.value = branch.email || '';
  branchStatus.value = (branch.status as any) || 'ACTIVE';
  branchLatitude.value = branch.latitude ?? null;
  branchLongitude.value = branch.longitude ?? null;
  branchCreatedAt.value = branch.createdAt ? String(branch.createdAt) : '';
  branchUpdatedAt.value = branch.updatedAt ? String(branch.updatedAt) : '';
};

const onBranchSelected = async () => {
  const found = availableBranches.value.find(b => b.id === selectedBranchId.value);
  if (found) {
    populateBranchFields(found);
  } else if (selectedBranchId.value) {
    try {
      const branchData = await api.get<StoreBranchResponse>(`/api/branches/${selectedBranchId.value}`);
      if (branchData) {
        populateBranchFields(branchData);
      }
    } catch (err) {
      console.error('Failed to fetch branch details:', err);
    }
  }
};

const makeBranchActive = async (branchId: string) => {
  try {
    const target = availableBranches.value.find(b => b.id === branchId);
    await vm.setActiveBranch(branchId, target?.name);
    showToast(`Switched active workspace branch to ${target?.name || 'selected branch'}`, 'success');
  } catch (err: any) {
    showToast(err.message || 'Failed to switch active branch', 'error');
  }
};

const switchToEditBranch = (branchId: string) => {
  selectedBranchId.value = branchId;
  onBranchSelected();
  profileTab.value = 'branch';
};

const copyBranchId = (id: string) => {
  if (!id) return;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(id);
    showToast('Branch ID copied to clipboard', 'info');
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

// Lazy-loaded section cache flags
const isStoreLoaded = ref(false);
const isUserLoaded = ref(false);
const isMakerCheckerPoliciesLoaded = ref(false);
const isPendingApprovalsLoaded = ref(false);

const loadStoreSettings = async (force = false) => {
  if (isStoreLoaded.value && !force) return;
  try {
    await vm.fetchSettings();
    storeName.value = vm.settings.value.name || '';
    storeTin.value = vm.settings.value.tin || '';
    storeCurrency.value = vm.settings.value.currency || 'TZS';
    storeTimezone.value = vm.settings.value.timezone || 'Africa/Dar_es_Salaam';
    storeVatMode.value = vm.settings.value.vatMode === 'EXCLUSIVE' ? 'EXCLUSIVE' : 'INCLUSIVE';
    enablePerpetualCogs.value = !!vm.settings.value.enablePerpetualCogs;

    // Load branches from API or fallback
    let branches: StoreBranchResponse[] = [];
    try {
      const branchesData = await api.get<StoreBranchResponse[]>('/api/branches');
      if (Array.isArray(branchesData) && branchesData.length > 0) {
        branches = branchesData;
      }
    } catch (e) {
      console.warn('Could not fetch branches from /api/branches, falling back to cache:', e);
    }

    if (branches.length === 0) {
      if (vm.settings.value.branches && vm.settings.value.branches.length > 0) {
        branches = vm.settings.value.branches;
      } else if (vm.userBranches.value && vm.userBranches.value.length > 0) {
        branches = vm.userBranches.value;
      }
    }

    availableBranches.value = branches;

    // Pick active branch or first available branch
    const activeId = currentBranchId.value;
    const targetBranch = branches.find(b => b.id === activeId) || branches[0];
    if (targetBranch) {
      selectedBranchId.value = targetBranch.id;
      populateBranchFields(targetBranch);
    }

    isStoreLoaded.value = true;
  } catch (err) {
    console.error('Failed to load store settings:', err);
  }
};

const loadUserProfile = async (force = false) => {
  if (isUserLoaded.value && !force) return;
  try {
    await fetchUserProfile();
    isUserLoaded.value = true;
  } catch (err) {
    console.error('Failed to load user profile:', err);
  }
};

// ==========================================
// MAKER-CHECKER (DUAL-AUTHORIZATION) STATE
// ==========================================
const ALL_MAKER_CHECKER_ACTIONS: MakerCheckerAction[] = [
  'PURCHASE_ORDER',
  'PURCHASE_RETURN',
  'SALE_REVERSAL',
  'CREDIT_SALE',
  'EXPENSE_PAYOUT',
  'STOCK_ADJUSTMENT',
  'STOCK_TRANSFER',
  'SALE_DISCOUNT'
];

const makerCheckerPolicies = ref<StoreApprovalPolicy[]>([]);
const pendingApprovals = ref<MakerCheckerRequest[]>([]);
const isLoadingPolicies = ref(false);
const isLoadingPending = ref(false);
const savingPolicyAction = ref<string | null>(null);
const selectedPolicyBranchId = ref<string>('');

// Decision modal state
const showDecisionModal = ref(false);
const decisionType = ref<'approve' | 'reject'>('approve');
const activeRequest = ref<MakerCheckerRequest | null>(null);
const decisionNotes = ref('');
const isSubmittingDecision = ref(false);

// Details modal state
const showDetailsModal = ref(false);
const detailsRequest = ref<MakerCheckerRequest | null>(null);
const requestDetails = ref<MakerCheckerRequestDetails | null>(null);
const isLoadingDetails = ref(false);

const getActionLabel = (action: MakerCheckerAction): string => {
  switch (action) {
    case 'PURCHASE_ORDER': return t('settings.actionPurchaseOrder');
    case 'PURCHASE_RETURN': return t('settings.actionPurchaseReturn');
    case 'SALE_REVERSAL': return t('settings.actionSaleReversal');
    case 'CREDIT_SALE': return t('settings.actionCreditSale');
    case 'EXPENSE_PAYOUT': return t('settings.actionExpensePayout');
    case 'STOCK_ADJUSTMENT': return t('settings.actionStockAdjustment');
    case 'STOCK_TRANSFER': return 'Stock Transfers';
    case 'SALE_DISCOUNT': return 'Checkout Discounts & Overrides';
    default: return action;
  }
};

const getActionDesc = (action: MakerCheckerAction): string => {
  switch (action) {
    case 'PURCHASE_ORDER': return t('settings.actionPurchaseOrderDesc');
    case 'PURCHASE_RETURN': return t('settings.actionPurchaseReturnDesc');
    case 'SALE_REVERSAL': return t('settings.actionSaleReversalDesc');
    case 'CREDIT_SALE': return t('settings.actionCreditSaleDesc');
    case 'EXPENSE_PAYOUT': return t('settings.actionExpensePayoutDesc');
    case 'STOCK_ADJUSTMENT': return t('settings.actionStockAdjustmentDesc');
    case 'STOCK_TRANSFER': return 'Require dual-authorization before transferring stock between branches or warehouses.';
    case 'SALE_DISCOUNT': return 'Require dual-authorization when cashier discounts exceed allowed limit or price is below purchase cost.';
    default: return '';
  }
};

const formatCurrency = (amount?: number): string => {
  if (amount == null) return `${storeCurrency.value || 'TZS'} 0`;
  return `${storeCurrency.value || 'TZS'} ${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const formatEmbeddedAmounts = (text?: string | null): string => {
  if (!text) return '';
  return text.replace(/\b(TZS|USD|EUR)\s+(\d+(?:\.\d+)?)\b/g, (_match, curr, numStr) => {
    const num = Number(numStr);
    if (!Number.isFinite(num)) return `${curr} ${numStr}`;
    const hasDecimal = numStr.includes('.');
    const formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: hasDecimal ? 2 : 0,
      maximumFractionDigits: 2
    });
    return `${curr} ${formatted}`;
  });
};

const formatDateTime = (dateStr?: string): string => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
};

const onPolicyBranchChanged = async () => {
  await fetchMakerCheckerPolicies(selectedPolicyBranchId.value || undefined);
};

const fetchMakerCheckerPolicies = async (branchId?: string) => {
  if (!canManagePolicies.value && !canViewMakerChecker.value) return;
  isLoadingPolicies.value = true;
  try {
    const list = await makerCheckerService.getPolicies(branchId || selectedPolicyBranchId.value || undefined);
    console.log('[MakerChecker] Successfully fetched policies from DB:', list);
    const policyMap = new Map<MakerCheckerAction, StoreApprovalPolicy>();
    (list || []).forEach(p => {
      const isEnabled = (p as any).enabled ?? p.isEnabled ?? false;
      const enforceDistinct = (p as any).enforceDistinctChecker ?? (p as any).distinctChecker ?? true;
      const allowOwner = (p as any).allowOwnerSelfApproval ?? (p as any).ownerSelfApproval ?? false;
      policyMap.set(p.actionType, {
        ...p,
        isEnabled,
        minAmountThreshold: Number(p.minAmountThreshold) || 0,
        maxCashierDiscountPercent: p.maxCashierDiscountPercent != null ? Number(p.maxCashierDiscountPercent) : (p.actionType === 'SALE_DISCOUNT' ? 5 : null),
        enforceDistinctChecker: enforceDistinct,
        allowOwnerSelfApproval: allowOwner
      });
    });

    makerCheckerPolicies.value = ALL_MAKER_CHECKER_ACTIONS.map(action => {
      const existing = policyMap.get(action);
      if (existing) {
        return { ...existing };
      }
      return {
        actionType: action,
        isEnabled: false,
        minAmountThreshold: 0,
        maxCashierDiscountPercent: action === 'SALE_DISCOUNT' ? 5 : null,
        allowedCheckerRole: 'ADMIN' as UserRole,
        enforceDistinctChecker: true,
        allowOwnerSelfApproval: false
      };
    });
  } catch (err: any) {
    console.error('Failed to load maker-checker policies from DB:', err);
    showToast(err.message || 'Failed to load approval policies', 'error');
  } finally {
    isLoadingPolicies.value = false;
  }
};

const fetchPendingApprovals = async () => {
  if (!canViewMakerChecker.value && !canApproveMakerChecker.value) return;
  isLoadingPending.value = true;
  try {
    const reqs = await makerCheckerService.getPendingRequests(activeBranchId?.value || undefined);
    pendingApprovals.value = reqs || [];
  } catch (err: any) {
    console.error('Failed to load pending requests from DB:', err);
  } finally {
    isLoadingPending.value = false;
  }
};

const handleSavePolicy = async (policy: StoreApprovalPolicy) => {
  if (!canManagePolicies.value) {
    showToast('Permission denied: You do not have permission to manage approval policies.', 'error');
    return;
  }
  savingPolicyAction.value = policy.actionType;
  try {
    const payload = {
      isEnabled: policy.isEnabled,
      enabled: policy.isEnabled,
      minAmountThreshold: Number(policy.minAmountThreshold) || 0,
      maxCashierDiscountPercent: policy.maxCashierDiscountPercent != null ? Number(policy.maxCashierDiscountPercent) : null,
      allowedCheckerRole: policy.allowedCheckerRole,
      enforceDistinctChecker: policy.enforceDistinctChecker,
      allowOwnerSelfApproval: policy.allowOwnerSelfApproval,
      storeBranchId: selectedPolicyBranchId.value || undefined
    };
    await makerCheckerService.updatePolicy(policy.actionType, payload as any);
    await fetchMakerCheckerPolicies(selectedPolicyBranchId.value || undefined);
    showToast(t('settings.policyUpdateSuccess', { action: getActionLabel(policy.actionType) }), 'success');
  } catch (err: any) {
    showToast(err.message || t('settings.policyUpdateFailed'), 'error');
  } finally {
    savingPolicyAction.value = null;
  }
};

// ==========================================
// SUPERVISOR PIN STATE & MANAGEMENT
// ==========================================
const hasSupervisorPin = ref(false);
const isSavingPin = ref(false);
const pinForm = ref({
  pin: '',
  confirmPin: ''
});
const pinErrors = ref<{ pin?: string; confirmPin?: string }>({});

const isManagerOrAdmin = computed(() => {
  const role = userRole.value || localStorage.getItem('cashierRole') || '';
  return ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(role);
});

const saveSupervisorPin = async () => {
  pinErrors.value = {};
  if (!pinForm.value.pin) {
    pinErrors.value.pin = 'PIN is required';
    return;
  }
  if (!/^\d{4}$/.test(pinForm.value.pin)) {
    pinErrors.value.pin = 'PIN must be exactly 4 digits (0-9)';
    return;
  }
  if (pinForm.value.pin !== pinForm.value.confirmPin) {
    pinErrors.value.confirmPin = 'PINs do not match';
    return;
  }

  const id = userId.value || localStorage.getItem('userId');
  if (!id) {
    showToast('User session ID not found.', 'error');
    return;
  }

  isSavingPin.value = true;
  try {
    await api.put(`/api/users/${id}/supervisor-pin`, { pin: pinForm.value.pin });
    showToast('Supervisor PIN configured successfully!', 'success');
    hasSupervisorPin.value = true;
    pinForm.value.pin = '';
    pinForm.value.confirmPin = '';
    accountSubView.value = 'overview';
  } catch (err: any) {
    showToast('Failed to save supervisor PIN: ' + (err.message || 'Server error'), 'error');
  } finally {
    isSavingPin.value = false;
  }
};

// ==========================================
// BRANCH PROMOTIONAL RULES STATE
// ==========================================
const branchDiscountRules = ref<BranchDiscountRule[]>([]);
const isLoadingDiscountRules = ref(false);
const selectedDiscountBranchId = ref<string>('');
const showCreatePromoModal = ref(false);
const isSavingPromoRule = ref(false);

const promoForm = ref({
  ruleName: '',
  discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED_AMOUNT',
  discountValue: 5,
  scope: 'ALL_PRODUCTS' as 'ALL_PRODUCTS' | 'CATEGORY' | 'PRODUCT',
  minOrderAmount: 0,
  startsAt: '',
  endsAt: '',
  isActive: true
});

const loadBranchDiscounts = async (branchId?: string) => {
  const bId = branchId || selectedDiscountBranchId.value || activeBranchId?.value || localStorage.getItem('branchId');
  if (!bId) return;
  selectedDiscountBranchId.value = bId;
  isLoadingDiscountRules.value = true;
  try {
    branchDiscountRules.value = await branchPricingService.getBranchDiscountRules(bId);
  } catch (err: any) {
    console.error('Failed to load branch discount rules:', err);
  } finally {
    isLoadingDiscountRules.value = false;
  }
};

const handleSavePromoRule = async () => {
  if (!promoForm.value.ruleName.trim()) {
    showToast('Promotion name is required', 'error');
    return;
  }
  if (!selectedDiscountBranchId.value) {
    showToast('Please select a branch first', 'error');
    return;
  }
  isSavingPromoRule.value = true;
  try {
    await branchPricingService.createBranchDiscountRule({
      storeBranchId: selectedDiscountBranchId.value,
      ruleName: promoForm.value.ruleName,
      discountType: promoForm.value.discountType,
      discountValue: Number(promoForm.value.discountValue) || 0,
      scope: promoForm.value.scope,
      minOrderAmount: Number(promoForm.value.minOrderAmount) || undefined,
      startsAt: promoForm.value.startsAt ? new Date(promoForm.value.startsAt).toISOString() : undefined,
      endsAt: promoForm.value.endsAt ? new Date(promoForm.value.endsAt).toISOString() : undefined,
      isActive: promoForm.value.isActive
    });
    showToast('Promotional rule created successfully!', 'success');
    showCreatePromoModal.value = false;
    promoForm.value = {
      ruleName: '',
      discountType: 'PERCENTAGE',
      discountValue: 5,
      scope: 'ALL_PRODUCTS',
      minOrderAmount: 0,
      startsAt: '',
      endsAt: '',
      isActive: true
    };
    await loadBranchDiscounts();
  } catch (err: any) {
    showToast('Failed to create promotional rule: ' + (err.message || 'Server error'), 'error');
  } finally {
    isSavingPromoRule.value = false;
  }
};

const handleDeletePromoRule = async (id: string) => {
  try {
    await branchPricingService.deleteBranchDiscountRule(id, selectedDiscountBranchId.value || undefined);
    showToast('Promotional rule removed', 'success');
    await loadBranchDiscounts();
  } catch (err: any) {
    showToast('Failed to delete promotional rule: ' + (err.message || 'Server error'), 'error');
  }
};

const openDetailsModal = async (req: MakerCheckerRequest) => {
  detailsRequest.value = req;
  requestDetails.value = null;
  showDetailsModal.value = true;
  isLoadingDetails.value = true;
  try {
    requestDetails.value = await makerCheckerService.getRequestDetails(req);
  } catch (err: any) {
    showToast(err.message || 'Failed to load full request details', 'error');
  } finally {
    isLoadingDetails.value = false;
  }
};

const handleApproveFromDetails = (req: MakerCheckerRequest) => {
  showDetailsModal.value = false;
  openDecisionModal(req, 'approve');
};

const handleRejectFromDetails = (req: MakerCheckerRequest) => {
  showDetailsModal.value = false;
  openDecisionModal(req, 'reject');
};

const inspectFromDecisionModal = () => {
  if (!activeRequest.value) return;
  const target = activeRequest.value;
  showDecisionModal.value = false;
  openDetailsModal(target);
};

const openDecisionModal = (req: MakerCheckerRequest, type: 'approve' | 'reject') => {
  activeRequest.value = req;
  decisionType.value = type;
  decisionNotes.value = '';
  showDecisionModal.value = true;
};

const submitDecision = async () => {
  if (!activeRequest.value) return;
  if (!canApproveMakerChecker.value) {
    showToast('Permission denied: You do not have permission to approve or reject requests.', 'error');
    return;
  }
  if (decisionType.value === 'reject' && !decisionNotes.value.trim()) {
    showToast('Rejection reason is required', 'error');
    return;
  }
  isSubmittingDecision.value = true;
  try {
    if (decisionType.value === 'approve') {
      await makerCheckerService.approveRequest(activeRequest.value.id, decisionNotes.value.trim() || undefined);
      showToast(`Request ${activeRequest.value.requestNumber} approved successfully`, 'success');
    } else {
      await makerCheckerService.rejectRequest(activeRequest.value.id, decisionNotes.value.trim());
      showToast(`Request ${activeRequest.value.requestNumber} rejected`, 'info');
    }
    showDecisionModal.value = false;
    await fetchPendingApprovals();
  } catch (err: any) {
    showToast(err.message || 'Failed to process decision', 'error');
  } finally {
    isSubmittingDecision.value = false;
  }
};

const loadMakerCheckerData = async (force = false) => {
  if (activeSection.value !== 'maker-checker' || !canAccessMakerChecker.value) return;
  const tasks: Promise<any>[] = [];
  if (canManagePolicies.value && (!isMakerCheckerPoliciesLoaded.value || force)) {
    tasks.push(
      fetchMakerCheckerPolicies().then(() => {
        isMakerCheckerPoliciesLoaded.value = true;
      })
    );
  }
  if ((canViewMakerChecker.value || canApproveMakerChecker.value) && (!isPendingApprovalsLoaded.value || force)) {
    tasks.push(
      fetchPendingApprovals().then(() => {
        isPendingApprovalsLoaded.value = true;
      })
    );
  }
  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
};

const loadDataForCurrentSection = async (force = false) => {
  switch (activeSection.value) {
    case 'profile':
      await loadStoreSettings(force);
      break;
    case 'account':
      await loadUserProfile(force);
      break;
    case 'maker-checker':
      await loadMakerCheckerData(force);
      break;
    case 'discounts':
      await loadBranchDiscounts();
      break;
    case 'hardware':
    case 'updates':
      // Hardware and desktop updates do not require REST backend calls
      break;
  }
};

const onRefreshPendingApprovals = () => {
  if (activeSection.value === 'maker-checker') {
    fetchPendingApprovals();
  } else {
    isPendingApprovalsLoaded.value = false;
  }
};

onMounted(async () => {
  checkAndAutoStart(route.path);
  syncSectionFromRoute();

  // Initialize Desktop Auto-Updater listener
  if (isElectronApp.value) {
    (window as any).ipcRenderer.on('updater:status-changed', onUpdateStatusChanged);
    try {
      const initial = await (window as any).ipcRenderer.invoke('updater:get-status');
      if (initial) {
        updateInfo.value = { ...updateInfo.value, ...initial };
      }
    } catch (_) {}
  }

  // Lazily load data strictly for the currently active section
  await loadDataForCurrentSection();

  window.addEventListener('refresh-pending-approvals', onRefreshPendingApprovals);
});

onUnmounted(() => {
  window.removeEventListener('refresh-pending-approvals', onRefreshPendingApprovals);
  if (isElectronApp.value && (window as any).ipcRenderer?.off) {
    (window as any).ipcRenderer.off('updater:status-changed', onUpdateStatusChanged);
  }
});

watch(activeSection, async (newSec) => {
  if (route.query.section !== newSec) {
    router.replace({ query: { ...route.query, section: newSec } });
  }
  await loadDataForCurrentSection();
});

watch(makerCheckerTab, async (newTab) => {
  if (activeSection.value === 'maker-checker' && route.query.tab !== newTab) {
    router.replace({ query: { ...route.query, tab: newTab } });
  }
  if (activeSection.value === 'maker-checker' && newTab === 'pending') {
    await fetchPendingApprovals();
  }
});

watch(() => activeBranchId.value, async (newBranchId, oldBranchId) => {
  if (newBranchId && newBranchId !== oldBranchId) {
    isStoreLoaded.value = false;
    isMakerCheckerPoliciesLoaded.value = false;
    isPendingApprovalsLoaded.value = false;
    currentBranchName.value = activeBranchName.value || currentBranchName.value;
    selectedBranchId.value = newBranchId;
    selectedPolicyBranchId.value = newBranchId;
    selectedDiscountBranchId.value = newBranchId;
    await Promise.all([
      fetchUserProfile(),
      loadDataForCurrentSection(true)
    ]);
  }
});

const handleSaveBranch = async () => {
  if (!selectedBranchId.value) {
    showToast('No branch selected to update', 'error');
    return;
  }
  if (!branchName.value.trim()) {
    showToast('Branch name is required', 'error');
    return;
  }
  isSavingBranch.value = true;
  try {
    const payload = {
      name: branchName.value.trim(),
      location: branchLocation.value.trim(),
      phone: branchPhone.value.trim(),
      email: branchEmail.value.trim(),
      status: branchStatus.value,
      latitude: branchLatitude.value !== null && !isNaN(Number(branchLatitude.value)) ? Number(branchLatitude.value) : undefined,
      longitude: branchLongitude.value !== null && !isNaN(Number(branchLongitude.value)) ? Number(branchLongitude.value) : undefined,
    };
    
    const updated = await vm.updateBranchDetails(selectedBranchId.value, payload);

    // Update in availableBranches
    const idx = availableBranches.value.findIndex(b => b.id === selectedBranchId.value);
    if (idx !== -1) {
      availableBranches.value[idx] = { ...availableBranches.value[idx], ...updated };
    }

    showToast(t('settings.branchUpdateSuccess') || 'Branch profile updated successfully', 'success');
  } catch (err: any) {
    console.error('Failed to update branch:', err);
    showToast(err.message || 'Failed to update branch profile', 'error');
  } finally {
    isSavingBranch.value = false;
  }
};

const handleSaveStore = async () => {
  if (!storeName.value.trim()) {
    showToast('Store name is required', 'error');
    return;
  }
  isSavingStore.value = true;
  try {
    await vm.updateSettings({
      name: storeName.value.trim(),
      tin: storeTin.value.trim(),
      physicalAddress: branchLocation.value || '',
      phone: branchPhone.value || '',
      email: branchEmail.value || '',
      currency: storeCurrency.value,
      timezone: storeTimezone.value,
      enablePerpetualCogs: true,
      vatMode: storeVatMode.value
    });

    showToast(t('settings.storeUpdateSuccess') || 'Store settings updated successfully', 'success');
  } catch (err: any) {
    console.error('Failed to update store settings:', err);
    showToast(err.message || 'Failed to update store settings', 'error');
  } finally {
    isSavingStore.value = false;
  }
};

const handleSave = async () => {
  try {
    if (activeSection.value === 'maker-checker' || activeSection.value === 'discounts') {
      return;
    }
    if (profileTab.value === 'branch') {
      await handleSaveBranch();
    } else {
      await handleSaveStore();
    }
  } catch (err: any) {
    showToast(err.message || 'Failed to save changes', 'error');
  }
};
</script>
