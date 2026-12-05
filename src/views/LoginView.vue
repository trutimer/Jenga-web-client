<template>
  <div class="min-h-screen w-full flex bg-surface-container-lowest antialiased font-sans">
    
    <!-- Left Section: Animated Feature Showcase (Hidden on smaller screens) -->
    <LoginFeatureShowcase 
      :paused="isLoggingIn || isZoomActive || showForgotModal || showConflictModal || showLicenseModal || showDownloadModal" 
    />

    <!-- Right Section: Login Form -->
    <div class="w-full lg:w-1/2 xl:w-[45%] flex flex-col justify-center items-center p-8 lg:p-16 relative bg-surface-container-lowest overflow-y-auto">
      
      <!-- Top Right: Language Option Switcher -->
      <div class="absolute top-6 right-6 z-20">
        <LanguageSelector variant="buttons" />
      </div>

      <!-- Decorative ambient background gradient -->
      <div class="absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,_#f1f5f9_0%,_transparent_60%)] pointer-events-none" />

      <main class="w-full max-w-[400px] flex flex-col gap-8 relative z-10 animate-fade-up min-h-[460px] pt-8 lg:pt-0">
        <!-- Jenga Logo Loading Visual Overlay during authentication -->
        <JengaLoader 
          v-if="isLoggingIn" 
          overlay 
          size="lg" 
          :label="showTwoFactorStep ? 'Verifying 2FA Code...' : $t('auth.authenticatingTerminal')" 
          :sublabel="showTwoFactorStep ? 'Connecting with Authenticator' : $t('auth.verifyingCredentials')" 
        />
        
        <!-- Header / Branding -->
        <header class="flex flex-col items-center gap-4 text-center">
          <div class="w-16 h-16 flex items-center justify-center drop-shadow-sm mb-2">
            <img src="/logo.svg" alt="Jenga Logo" class="w-full h-full object-contain" />
          </div>
          <div>
            <h1 class="text-3xl font-bold text-on-surface tracking-tight">
              {{ showTwoFactorStep ? 'Two-Factor Authentication' : $t('auth.welcomeBack') }}
            </h1>
            <p class="text-sm font-semibold text-on-surface-variant mt-2">
              {{ showTwoFactorStep ? 'Enter the 6-digit code from Google Authenticator' : $t('auth.signInSubtitle') }}
            </p>
          </div>
        </header>

        <!-- Locked Terminal Banner (Blocks Cashier Access) -->
        <div 
          v-if="deviceLockStateRef.locked" 
          class="p-4 rounded-2xl bg-gradient-to-br from-rose-500/10 via-error-container/30 to-amber-500/10 border border-error/30 shadow-sm flex flex-col gap-3 animate-fade-up"
        >
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-error text-white flex items-center justify-center shrink-0 shadow-md shadow-error/25">
              <ShieldOff class="w-5 h-5" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-sm font-black text-error tracking-tight">{{ $t('devices.terminalLockedTitle') }}</h3>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-error/15 text-error border border-error/25">
                  {{ $t('devices.lockedBadge') }}
                </span>
              </div>
              <p class="text-xs text-on-surface-variant leading-relaxed mt-1 font-medium">
                {{ deviceLockStateRef.info?.message || $t('devices.terminalLockedDesc') }}
              </p>
            </div>
          </div>

          <div v-if="deviceLockStateRef.info?.reason || deviceLockStateRef.info?.lockedAt" class="bg-surface-container-lowest/80 rounded-xl px-3 py-2 border border-error/15 text-[11px] flex flex-wrap items-center justify-between gap-2 font-mono text-on-surface-variant">
            <span v-if="deviceLockStateRef.info?.reason" class="truncate">
              <strong class="text-on-surface">{{ $t('devices.reasonLabel') }}:</strong> {{ deviceLockStateRef.info.reason }}
            </span>
            <span v-if="deviceLockStateRef.info?.lockedAt" class="text-[10px] text-outline shrink-0">
              {{ formatLastActive(deviceLockStateRef.info.lockedAt) }}
            </span>
          </div>

          <div class="flex items-center justify-between gap-2 pt-0.5">
            <span class="text-[11px] font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
              <Clock class="w-3.5 h-3.5 shrink-0" />
              <span>{{ $t('devices.shiftPreservedNotice') }}</span>
            </span>
            <button
              type="button"
              @click="checkDeviceUnlockStatus"
              :disabled="isCheckingLockStatus"
              class="px-3 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-surface-container border border-outline-variant text-[11px] font-bold text-primary transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-2xs disabled:opacity-50"
            >
              <RotateCw class="w-3 h-3" :class="isCheckingLockStatus ? 'animate-spin' : ''" />
              <span>{{ isCheckingLockStatus ? $t('devices.checkingStatus') : $t('devices.checkStatus') }}</span>
            </button>
          </div>
        </div>

        <!-- 2FA Step Form -->
        <form v-if="showTwoFactorStep" @submit.prevent="() => handleTwoFactorSubmit(false)" class="flex flex-col gap-5">
          <div v-if="error" class="p-3 bg-error-container text-on-error-container rounded-lg text-sm font-medium border border-error/10 flex items-center gap-2">
            <span class="font-bold flex-shrink-0">!</span>
            <span>{{ error }}</span>
          </div>

          <div class="p-4 bg-primary-container/10 border border-primary/20 rounded-2xl flex items-center gap-3 text-xs text-on-surface-variant font-medium">
            <ShieldCheck class="w-6 h-6 text-primary shrink-0" />
            <div>
              <div class="font-bold text-on-surface">Protected Account</div>
              <div>Google Authenticator 2FA is active on this account.</div>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <label class="text-xs font-mono font-bold uppercase tracking-wider text-outline" for="totpCode">
              6-Digit Authenticator Code
            </label>
            <div class="relative flex items-center group">
              <KeyRound class="absolute left-4 text-outline w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input 
                id="totpCode"
                name="totpCode"
                type="text"
                v-model="totpCode"
                maxlength="6"
                placeholder="000000"
                autofocus
                class="w-full h-14 pl-12 pr-4 bg-surface-container-low border border-outline-variant rounded-xl text-xl font-mono tracking-widest text-center text-on-surface focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant/60"
                required
              />
            </div>
          </div>

          <!-- Actions -->
          <button 
            ref="twoFactorButtonRef"
            type="submit"
            :disabled="isLoggingIn || totpCode.length < 6 || isZoomActive"
            class="w-full h-14 bg-primary text-on-primary rounded-xl font-bold hover:bg-opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2 shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
          >
            <RotateCw v-if="isLoggingIn" class="w-5 h-5 animate-spin text-white" />
            <span>{{ isLoggingIn ? 'Verifying...' : 'Verify & Sign In' }}</span>
            <ArrowRight v-if="!isLoggingIn" class="w-5 h-5" />
          </button>

          <button 
            type="button"
            @click="cancelTwoFactorStep"
            class="w-full h-11 bg-transparent hover:bg-surface-container text-on-surface-variant text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            Cancel and try another account
          </button>
        </form>

        <!-- Standard Login Form -->
        <form v-else @submit.prevent="() => handleSubmit(false)" class="flex flex-col gap-5">
          
          <div v-if="error" class="p-3 bg-error-container text-on-error-container rounded-lg text-sm font-medium border border-error/10 flex items-center gap-2">
            <span class="font-bold flex-shrink-0">!</span>
            <span>{{ error }}</span>
          </div>

          <!-- Phone Number Input -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-mono font-bold uppercase tracking-wider text-outline" for="phone">
              {{ $t('auth.phoneLabel') }}
            </label>
            <div class="relative flex items-center group">
              <Phone class="absolute left-4 text-outline w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input 
                id="phone"
                name="phone"
                type="tel"
                v-model="phone"
                :placeholder="$t('auth.phonePlaceholder')"
                class="w-full h-14 pl-12 pr-4 bg-surface-container-low border border-outline-variant rounded-xl text-md font-sans text-on-surface focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant/60"
                required
              />
            </div>
          </div>

          <!-- Password Input -->
          <div class="flex flex-col gap-2">
            <div class="flex justify-between items-end">
              <label class="text-xs font-mono font-bold uppercase tracking-wider text-outline" for="password">
                {{ $t('auth.passwordLabel') }}
              </label>
              <button 
                type="button"
                @click="alertForgot"
                class="text-xs font-mono font-semibold text-primary hover:text-primary-container transition-colors cursor-pointer"
              >
                {{ $t('auth.forgotPassword') }}
              </button>
            </div>
            <div class="relative flex items-center group">
              <Lock class="absolute left-4 text-outline w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input 
                id="password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                v-model="password"
                :placeholder="$t('auth.passwordPlaceholder')"
                class="w-full h-14 pl-12 pr-12 bg-surface-container-low border border-outline-variant rounded-xl text-md font-sans text-on-surface focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-outline-variant/60"
                required
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-4 text-outline hover:text-on-surface transition-colors cursor-pointer flex items-center justify-center p-1 rounded-md"
              >
                <component :is="showPassword ? EyeOff : Eye" class="w-5 h-5" />
              </button>
            </div>
          </div>

          <!-- Options Row -->
          <div class="flex items-center gap-3 mt-1">
            <input 
              id="remember"
              name="remember"
              type="checkbox"
              v-model="remember"
              class="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary/20 bg-surface-container-low cursor-pointer accent-primary"
            />
            <label class="text-sm font-semibold text-on-surface-variant cursor-pointer select-none" for="remember">
              {{ $t('auth.rememberTerminal') }}
            </label>
          </div>

          <!-- Submit Action -->
          <button 
            ref="loginButtonRef"
            type="submit"
            :disabled="isLoggingIn || isZoomActive"
            class="w-full h-14 bg-primary text-on-primary rounded-xl font-bold hover:bg-opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2 shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
          >
            <RotateCw v-if="isLoggingIn" class="w-5 h-5 animate-spin text-white" />
            <span>{{ isLoggingIn ? $t('auth.authenticating') : $t('auth.signInButton') }}</span>
            <ArrowRight v-if="!isLoggingIn" class="w-5 h-5" />
          </button>

          <!-- Cloudflare Turnstile Bot Defense (Web Only) -->
          <div v-if="!isElectron()" class="w-full my-1">
            <TurnstileWidget 
              ref="turnstileRef"
              action="login"
              @success="handleTurnstileSuccess"
              @expire="handleTurnstileExpire"
              @error="handleTurnstileError"
            />
          </div>
        </form>

        <!-- Footer Status Indicators -->
        <footer class="mt-4 pt-6 flex flex-wrap justify-center lg:justify-start items-center gap-4 text-xs font-mono text-outline border-t border-outline-variant/30">
          <div class="flex items-center gap-1.5 font-medium text-primary">
            <ShieldCheck class="w-4 h-4" />
            <span>{{ $t('auth.enterpriseEdition') }}</span>
          </div>
          <div class="w-1 h-1 rounded-full bg-outline-variant" />
          <div class="flex items-center gap-1.5">
            <span>{{ appVersion }}</span>
          </div>
          <template v-if="!isElectronApp">
            <div class="w-1 h-1 rounded-full bg-outline-variant" />
            <button
              type="button"
              @click="showDownloadModal = true"
              class="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer text-on-surface-variant/80 hover:text-primary font-medium"
              :title="$t('topNav.downloadDesktopTooltip')"
            >
              <Download class="w-3.5 h-3.5 text-primary" />
              <span>{{ $t('topNav.desktopApp') }}</span>
            </button>
          </template>
        </footer>
        
      </main>
    </div>

    <!-- Download Desktop App Modal -->
    <DownloadDesktopModal 
      :isOpen="showDownloadModal" 
      :onClose="() => showDownloadModal = false"
    />

    <!-- Password Reset Flow Modal -->
    <div v-if="showForgotModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#122131]/60 backdrop-blur-sm">
      <div class="bg-surface-container-lowest rounded-2xl w-full max-w-md p-6 shadow-xl border border-outline-variant flex flex-col gap-4 animate-fade-up">
        <div class="flex justify-between items-center">
          <h3 class="text-lg font-bold text-on-surface">
            {{ resetStep === 'REQUEST' ? $t('auth.passwordResetTitle') : 'Confirm Password Reset' }}
          </h3>
          <button @click="closeForgotModal" class="text-outline hover:text-on-surface transition-colors cursor-pointer">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div v-if="resetMessage" class="p-3 bg-primary-container/20 text-primary border border-primary/20 rounded-xl text-xs font-semibold">
          {{ resetMessage }}
        </div>

        <div v-if="resetError" class="p-3 bg-error-container text-on-error-container border border-error/20 rounded-xl text-xs font-semibold">
          {{ resetError }}
        </div>

        <!-- Step 1: Request Reset Code -->
        <form v-if="resetStep === 'REQUEST'" @submit.prevent="handleRequestReset" class="flex flex-col gap-4">
          <p class="text-xs text-on-surface-variant leading-relaxed">
            Enter your registered Phone Number or Email address to receive a 6-digit password reset verification code.
          </p>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-mono font-bold uppercase text-outline">Phone / Email</label>
            <input 
              type="text"
              v-model="resetIdentifier"
              placeholder="e.g. 255700000000 or user@dukapro.tz"
              class="w-full h-12 px-4 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface focus:outline-none focus:border-primary"
              required
            />
          </div>

          <TurnstileWidget 
            v-if="!isElectron()"
            ref="resetTurnstileRef"
            action="password_reset_request"
            @success="token => resetTurnstileToken = token"
            @expire="resetTurnstileToken = ''"
          />

          <div class="flex gap-2 mt-2">
            <button 
              type="button" 
              @click="closeForgotModal" 
              class="flex-1 h-11 bg-surface-container-high text-on-surface rounded-xl font-bold hover:bg-outline-variant/20 transition-all cursor-pointer text-xs"
            >
              {{ $t('common.cancel') }}
            </button>
            <button 
              type="submit" 
              :disabled="isResetting" 
              class="flex-1 h-11 bg-primary text-on-primary rounded-xl font-bold hover:bg-opacity-95 transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RotateCw v-if="isResetting" class="w-4 h-4 animate-spin" />
              <span>Send Code</span>
            </button>
          </div>
        </form>

        <!-- Step 2: Confirm Reset Code & Set New Password -->
        <form v-else-if="resetStep === 'CONFIRM'" @submit.prevent="handleConfirmReset" class="flex flex-col gap-4">
          <p class="text-xs text-on-surface-variant leading-relaxed">
            Enter the 6-digit code sent to your email and your new password.
          </p>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-mono font-bold uppercase text-outline">6-Digit Code</label>
            <input 
              type="text"
              v-model="resetOtpCode"
              placeholder="e.g. 123456"
              maxlength="6"
              class="w-full h-12 px-4 bg-surface-container-low border border-outline-variant rounded-xl text-sm font-mono tracking-widest text-center text-on-surface focus:outline-none focus:border-primary"
              required
            />
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-mono font-bold uppercase text-outline">New Password</label>
            <input 
              type="password"
              v-model="resetNewPassword"
              placeholder="Minimum 6 characters"
              class="w-full h-12 px-4 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface focus:outline-none focus:border-primary"
              required
            />
          </div>

          <TurnstileWidget 
            v-if="!isElectron()"
            ref="confirmTurnstileRef"
            action="password_reset_confirm"
            @success="token => confirmTurnstileToken = token"
            @expire="confirmTurnstileToken = ''"
          />

          <div class="flex gap-2 mt-2">
            <button 
              type="button" 
              @click="resetStep = 'REQUEST'" 
              class="flex-1 h-11 bg-surface-container-high text-on-surface rounded-xl font-bold hover:bg-outline-variant/20 transition-all cursor-pointer text-xs"
            >
              Back
            </button>
            <button 
              type="submit" 
              :disabled="isResetting" 
              class="flex-1 h-11 bg-primary text-on-primary rounded-xl font-bold hover:bg-opacity-95 transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RotateCw v-if="isResetting" class="w-4 h-4 animate-spin" />
              <span>Reset Password</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- License Error Modal -->
    <div v-if="showLicenseModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#122131]/70 backdrop-blur-md">
      <div class="bg-surface-container-lowest rounded-3xl w-full max-w-md p-8 shadow-2xl border border-outline-variant flex flex-col gap-5 animate-fade-up relative overflow-hidden">
        <!-- Accent top bar -->
        <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-blue-500 to-purple-500"></div>
        
        <div class="flex justify-between items-start mt-2">
          <div class="w-12 h-12 rounded-2xl bg-error/10 text-error flex items-center justify-center shadow-inner">
            <ShieldAlert class="w-6 h-6 stroke-[2.5px]" />
          </div>
          <button @click="showLicenseModal = false" class="text-outline hover:text-on-surface transition-colors cursor-pointer bg-surface-container p-2 rounded-full">
            <X class="w-5 h-5" />
          </button>
        </div>
        
        <div>
          <h3 class="text-xl font-black text-on-surface tracking-tight mb-2">{{ $t('auth.licenseFailedTitle') }}</h3>
          <p class="text-sm text-on-surface-variant leading-relaxed font-medium">
            {{ $t('auth.licenseFailedMessage') }}
          </p>
        </div>
        
        <div class="mt-4 flex flex-col gap-3">
          <a 
            href="https://sintax.tz/pricing" 
            target="_blank"
            rel="noopener noreferrer"
            class="w-full h-12 bg-primary text-white rounded-xl font-bold hover:bg-opacity-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/25 cursor-pointer no-underline"
          >
            <span>{{ $t('auth.buyLicense') }}</span>
            <ExternalLink class="w-4 h-4" />
          </a>
          <button 
            @click="showLicenseModal = false" 
            class="w-full h-12 bg-transparent border border-outline-variant text-on-surface-variant rounded-xl font-bold hover:bg-surface-container transition-all cursor-pointer"
          >
            {{ $t('common.close') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Device Conflict Resolution Modal -->
    <div v-if="showConflictModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#122131]/75 backdrop-blur-md">
      <div class="bg-surface-container-lowest rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl border border-outline-variant flex flex-col gap-6 animate-fade-up relative overflow-hidden">
        <!-- Accent top gradient -->
        <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500"></div>

        <div class="flex items-start justify-between">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle class="w-6 h-6 stroke-[2.2px]" />
            </div>
            <div>
              <span class="text-xs font-mono font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full inline-block mb-1">
                Single Session Policy
              </span>
              <h3 class="text-xl font-black text-on-surface tracking-tight">Account Active Elsewhere</h3>
            </div>
          </div>
          <button @click="closeConflictModal" class="text-outline hover:text-on-surface transition-colors cursor-pointer bg-surface-container p-2 rounded-full">
            <X class="w-5 h-5" />
          </button>
        </div>

        <p class="text-sm text-on-surface-variant leading-relaxed">
          {{ conflictMessage || 'Your account is already signed in on another device or terminal. DukaPro enforces a single-device session policy to ensure cash accountability, order accuracy, and data security.' }}
        </p>

        <!-- Conflicting Device Details Card -->
        <div v-if="conflictDevice" class="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-4 flex flex-col gap-3">
          <div class="text-xs font-mono font-bold uppercase tracking-wider text-outline flex items-center justify-between">
            <span>Currently Active Device</span>
            <span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 text-[10px] font-bold">
              {{ conflictDevice.status || 'ACTIVE' }}
            </span>
          </div>

          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-xl bg-surface-container-highest flex items-center justify-center text-primary shrink-0">
              <Smartphone v-if="conflictDevice.deviceType === 'MOBILE'" class="w-6 h-6" />
              <Monitor v-else-if="conflictDevice.deviceType === 'DESKTOP'" class="w-6 h-6" />
              <Globe v-else class="w-6 h-6" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="font-bold text-sm text-on-surface truncate">
                {{ conflictDevice.deviceModel || conflictDevice.deviceManufacturer || 'Registered Device' }}
              </div>
              <div class="text-xs text-on-surface-variant truncate">
                {{ conflictDevice.osName }} {{ conflictDevice.osVersion }} • {{ conflictDevice.deviceType || 'Terminal' }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-2 border-t border-outline-variant/40 text-xs text-outline font-medium">
            <Clock class="w-4 h-4 text-outline-variant shrink-0" />
            <span>Last activity: <strong class="text-on-surface-variant">{{ formatLastActive(conflictDevice.lastActiveAt) }}</strong></span>
          </div>
        </div>

        <!-- Transfer Notice -->
        <div class="bg-primary/5 border border-primary/20 rounded-2xl p-3.5 text-xs text-on-surface-variant flex items-start gap-2.5">
          <ArrowRightLeft class="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div class="leading-relaxed">
            Transferring will <strong class="text-on-surface">disconnect the active session</strong> on the other device and transfer authorization directly to this terminal.
          </div>
        </div>

        <!-- Actions -->
        <div class="flex flex-col-reverse sm:flex-row gap-3 mt-1">
          <button 
            type="button" 
            @click="closeConflictModal"
            class="flex-1 h-12 bg-transparent border border-outline-variant text-on-surface-variant rounded-xl font-bold hover:bg-surface-container transition-all cursor-pointer text-sm"
          >
            Cancel
          </button>

          <button 
            type="button" 
            @click="handleConfirmTransfer"
            :disabled="isTransferring"
            class="flex-1 h-12 bg-primary text-on-primary rounded-xl font-bold hover:bg-opacity-95 active:scale-[0.98] transition-all cursor-pointer text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/25 disabled:opacity-50"
          >
            <RotateCw v-if="isTransferring" class="w-4 h-4 animate-spin text-white" />
            <ArrowRightLeft v-if="!isTransferring" class="w-4 h-4" />
            <span>{{ isTransferring ? 'Transferring Session...' : 'Transfer to This Device' }}</span>
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAppViewModel } from '../viewmodels/useAppViewModel';
import { api } from '../services/api';
import { isElectron, cacheAuthCredentials } from '../services/offlineSalesService';
import { generateSalt, hashPasswordWithSalt } from '../utils/cryptoAuth';
import { t } from '../i18n';
import LanguageSelector from '../components/common/LanguageSelector.vue';
import JengaLoader from '../components/common/JengaLoader.vue';
import TurnstileWidget from '../components/common/TurnstileWidget.vue';
import DownloadDesktopModal from '../components/common/DownloadDesktopModal.vue';
import LoginFeatureShowcase from '../components/auth/LoginFeatureShowcase.vue';
import { 
  Phone, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  ShieldAlert, 
  ShieldOff,
  ExternalLink, 
  X, 
  RotateCw,
  KeyRound,
  AlertTriangle,
  Smartphone,
  Monitor,
  Globe,
  Clock,
  ArrowRightLeft,
  Download,
  CheckCircle2
} from 'lucide-vue-next';
import {
  getDesktopDeviceMetadata,
  clearAuthStorage,
  deviceLockStateRef,
  getDeviceLockState,
  setDeviceLockState,
  deviceService
} from '../services/deviceService';
import { showToast } from '../services/toastService';
import { parseJwtPayload } from '../services/authSession';
import { isZoomActive, triggerLoginZoom } from '../services/loginAnimation';

const vm = useAppViewModel();

const appVersion = typeof __APP_VERSION__ !== 'undefined' ? `v${__APP_VERSION__}` : 'v4.7.0';
const isElectronApp = ref(isElectron());
const showDownloadModal = ref(false);

const phone = ref(localStorage.getItem('lastPhone') || '');
const password = ref('');
const showPassword = ref(false);
const remember = ref(true);
const error = ref('');
const isLoggingIn = ref(false);

// Submit Button Zoom Animation State
const loginButtonRef = ref<HTMLButtonElement | null>(null);
const twoFactorButtonRef = ref<HTMLButtonElement | null>(null);

// Single Device Conflict State
const isTransferring = ref(false);
const showConflictModal = ref(false);
const conflictDevice = ref<any>(null);
const conflictMessage = ref('');

const formatLastActive = (dateStr?: string) => {
  if (!dateStr) return 'Recently active';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return dateStr;
  }
};

const showTwoFactorStep = ref(false);
const totpCode = ref('');
const pendingTwoFactorToken = ref('');

const turnstileRef = ref<any>(null);
const turnstileToken = ref('');

// Password Reset Modal State
const showForgotModal = ref(false);
const resetStep = ref<'REQUEST' | 'CONFIRM'>('REQUEST');
const resetIdentifier = ref('');
const resetOtpCode = ref('');
const resetNewPassword = ref('');
const resetTurnstileToken = ref('');
const confirmTurnstileToken = ref('');
const isResetting = ref(false);
const resetMessage = ref('');
const resetError = ref('');
const resetTurnstileRef = ref<any>(null);
const confirmTurnstileRef = ref<any>(null);

const showLicenseModal = ref(false);

const handleTurnstileSuccess = (token: string) => {
  turnstileToken.value = token;
};

const handleTurnstileExpire = () => {
  turnstileToken.value = '';
};

const handleTurnstileError = (err: any) => {
  console.warn('[Cloudflare Turnstile] Verification notice/error:', err);
  turnstileToken.value = '';
  const errStr = String(err);
  if (errStr.includes('110200')) {
    error.value = 'Turnstile error: Domain not allowed (Code 110200). Ensure this domain is added to your Cloudflare Dashboard.';
  }
  // Transient timeouts (like 600010) or heartbeats (300030) are handled by Turnstile's built-in auto-retry
};

const getDeviceFingerprint = async () => {
  if ((window as any).ipcRenderer) {
    try {
      return await (window as any).ipcRenderer.invoke('get-fingerprint');
    } catch (e) {
      console.error('Failed to get hardware fingerprint', e);
      return null;
    }
  }
  return null;
};

const isCheckingLockStatus = ref(false);

const checkDeviceUnlockStatus = async () => {
  if (isCheckingLockStatus.value) return;
  isCheckingLockStatus.value = true;
  try {
    const fp = await getDeviceFingerprint();
    const res = await deviceService.checkCurrentDeviceStatus(fp || undefined);
    if (res && !res.locked) {
      error.value = '';
      showToast(t('devices.deviceUnlockedToast'), 'success');
    } else if (res?.locked) {
      showToast(t('devices.stillLockedToast'), 'warning');
    }
  } catch {
    showToast(t('devices.statusCheckFailedToast'), 'error');
  } finally {
    isCheckingLockStatus.value = false;
  }
};

onMounted(async () => {
  await getDeviceLockState();
  if (isElectron() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
    const fp = await getDeviceFingerprint();
    await deviceService.checkCurrentDeviceStatus(fp || undefined);
  }
});

const processSuccessfulLogin = async (res: any) => {
  if (isElectron() && res.user?.role === 'SUPER_ADMIN') {
    isLoggingIn.value = false;
    clearAuthStorage();
    error.value = t('auth.desktopSuperAdminError');
    return;
  }

  if (res.user && res.user.role === 'SUPER_ADMIN') {
    isLoggingIn.value = false;
    clearAuthStorage();
    error.value = t('auth.superAdminTerminalError');
    return;
  }

  if ((res.user?.role || '').toUpperCase() === 'CASHIER' && deviceLockStateRef.value.locked) {
    isLoggingIn.value = false;
    clearAuthStorage();
    error.value = t('devices.lockedCashierBlocked');
    return;
  }

  localStorage.setItem('accessToken', res.accessToken);

  // Store permissions immediately from login response or token claims
  let permissionsToStore: string[] = [];
  if (res.user && Array.isArray(res.user.permissions)) {
    permissionsToStore = res.user.permissions;
  } else if (res.accessToken) {
    const payload = parseJwtPayload(res.accessToken);
    if (payload && Array.isArray(payload.permissions)) {
      permissionsToStore = payload.permissions;
    }
  }
  localStorage.setItem('userPermissions', JSON.stringify(permissionsToStore));
  vm.userPermissions.value = permissionsToStore;

  if (res.user) {
    localStorage.setItem('userId', res.user.id);
    localStorage.setItem('twoFactorEnabled', String(!!res.user.twoFactorEnabled));
    if (res.user.twoFactorRemindAt) {
      localStorage.setItem('twoFactorRemindAt', res.user.twoFactorRemindAt);
    } else {
      localStorage.removeItem('twoFactorRemindAt');
    }
    if (res.user.twoFactorPrompt || (!res.user.twoFactorEnabled && !res.user.twoFactorRemindAt)) {
      sessionStorage.setItem('pending2FaPrompt', 'true');
    }
  }

  // Check if login API includes boolean flag 'hasTakenTour' / 'has_taken_tour'
  // Activate the tour ONLY if hasTakenTour / has_taken_tour is FALSE
  const userObj = res.user || {};
  const hasTourFlag = 'hasTakenTour' in userObj || 'has_taken_tour' in userObj || 'hasTakenTour' in res || 'has_taken_tour' in res;
  const rawHasTakenTour = userObj.hasTakenTour ?? userObj.has_taken_tour ?? res.hasTakenTour ?? res.has_taken_tour;

  const role = (res.user?.role || '').toUpperCase();
  const isEligibleRole = role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'MANAGER';

  if (isEligibleRole) {
    if (hasTourFlag && rawHasTakenTour !== undefined && rawHasTakenTour !== null) {
      localStorage.setItem('hasTakenTour', String(rawHasTakenTour));
      // Activate ONLY if hasTakenTour is false (first time)
      if (!rawHasTakenTour) {
        sessionStorage.setItem('jenga_tour_pending_poc', 'true');
      } else {
        sessionStorage.removeItem('jenga_tour_pending_poc');
      }
    } else {
      // Fallback POC mode if backend doesn't send the field yet
      sessionStorage.setItem('jenga_tour_pending_poc', 'true');
    }
  } else {
    sessionStorage.removeItem('jenga_tour_pending_poc');
  }

  // 1. Resolve store and branch identifiers
  let storeId = res.user?.storeId || '';
  let branchId = res.branchId || res.user?.branchId || '';

  // 2. Persist user stores immediately for multi-store support
  if (res.user?.stores && Array.isArray(res.user.stores)) {
    localStorage.setItem('userStores', JSON.stringify(res.user.stores));
    vm.userStores.value = res.user.stores;
    if (!storeId && res.user.stores.length > 0) {
      storeId = res.user.stores[0].id;
    }
    const activeStore = res.user.stores.find((s: any) => s.id === storeId);
    if (activeStore?.name) {
      localStorage.setItem('storeName', activeStore.name);
      vm.activeStoreName.value = activeStore.name;
    }
  }

  // 3. Persist user branches immediately
  if (res.user?.branches && Array.isArray(res.user.branches)) {
    localStorage.setItem('userBranches', JSON.stringify(res.user.branches));
    vm.userBranches.value = res.user.branches;
    const activeBranch = res.user.branches.find((b: any) => b.id === branchId);
    if (activeBranch?.name) {
      localStorage.setItem('branchName', activeBranch.name);
      vm.activeBranchName.value = activeBranch.name;
    }
  }
  if (!localStorage.getItem('branchName') && res.user?.stores) {
    const allBranches = res.user.stores.flatMap((s: any) => s.branches || []);
    const activeBranch = allBranches.find((b: any) => b.id === branchId);
    if (activeBranch?.name) {
      localStorage.setItem('branchName', activeBranch.name);
      vm.activeBranchName.value = activeBranch.name;
    }
  }

  // 4. Fallback lookup for store/branch if still missing
  if (res.offline) {
    branchId = branchId || localStorage.getItem('branchId') || '';
    storeId = storeId || localStorage.getItem('storeId') || '';
  } else if (!storeId) {
    try {
      const stores = await api.get('/api/stores');
      if (stores && stores.length > 0) {
        const firstStore = stores[0];
        storeId = firstStore.id;
        if (firstStore.branches && firstStore.branches.length > 0) {
          branchId = firstStore.branches[0].id;
        }
      }
    } catch (err) {
      console.error('Failed to resolve store/branch:', err);
    }
  } else if (!branchId && res.user?.role !== 'ADMIN') {
    try {
      const storeData = await api.get(`/api/stores/${storeId}`);
      if (storeData && storeData.branches && storeData.branches.length > 0) {
        branchId = storeData.branches[0].id;
      }
    } catch (err) {
      console.error('Failed to resolve branch:', err);
    }
  }

  // 5. Store authentication session details
  localStorage.setItem('userId', res.user.id);
  localStorage.setItem('cashierId', res.user.id);
  localStorage.setItem('storeId', storeId || '');
  localStorage.setItem('cashierName', res.user.fullName);
  localStorage.setItem('cashierRole', res.user.role || '');
  vm.userId.value = res.user.id;
  vm.activeStoreId.value = storeId || null;
  vm.userRole.value = res.user.role || null;
  vm.user.value = res.user.fullName;

  // 6. If ADMIN, clear branchId so branch/store selection is always required on initial login
  if (res.user.role === 'ADMIN') {
    localStorage.removeItem('branchId');
    vm.activeBranchId.value = null;

    localStorage.setItem('lastPhone', phone.value);
    if (!remember.value) {
      sessionStorage.setItem('forgetPhoneOnLogout', 'true');
    } else {
      sessionStorage.removeItem('forgetPhoneOnLogout');
    }

    const activeBtn = showTwoFactorStep.value ? twoFactorButtonRef.value : loginButtonRef.value;
    await triggerLoginZoom(activeBtn, {
      label: 'JENGA',
      sublabel: 'Redirecting to Branch Selection...',
      onMidpoint: () => {
        isLoggingIn.value = false;
        vm.handleLogin(res.user.fullName, null);
      }
    });
    return;
  }

  // 7. Non-ADMIN: persist branchId and offline credentials if applicable
  localStorage.setItem('branchId', branchId || '');
  vm.activeBranchId.value = branchId || null;

  // Cache credentials in SQLite for subsequent offline access (strictly Cashiers)
  if (!res.offline && isElectron() && (res.user.role || '').toUpperCase() === 'CASHIER' && branchId && password.value) {
    try {
      const salt = generateSalt();
      const hash = await hashPasswordWithSalt(password.value, salt);
      await cacheAuthCredentials(res.user, res.accessToken, branchId, hash, salt);
    } catch (err) {
      console.error('Failed to cache auth credentials on login:', err);
    }
  }

  localStorage.setItem('lastPhone', phone.value);
  if (!remember.value) {
    sessionStorage.setItem('forgetPhoneOnLogout', 'true');
  } else {
    sessionStorage.removeItem('forgetPhoneOnLogout');
  }

  const activeBtn = showTwoFactorStep.value ? twoFactorButtonRef.value : loginButtonRef.value;
  await triggerLoginZoom(activeBtn, {
    label: 'JENGA',
    sublabel: 'Welcome to DukaPro',
    onMidpoint: () => {
      isLoggingIn.value = false;
      vm.handleLogin(res.user.fullName, branchId || '');
    }
  });
};

const handleSubmit = async (confirmTransfer: boolean = false) => {
  if (!phone.value.trim()) {
    error.value = t('auth.enterPhoneError');
    return;
  }
  if (!password.value) {
    error.value = t('auth.enterPasswordError');
    return;
  }

  if (confirmTransfer) {
    isTransferring.value = true;
  } else {
    isLoggingIn.value = true;
  }
  error.value = '';

  try {
    const isDesktop = isElectron();
    const deviceFingerprint = await getDeviceFingerprint();
    const desktopMetadata = getDesktopDeviceMetadata(confirmTransfer, deviceFingerprint);

    // If device is locally marked locked and we are online, re-verify live status first
    if (deviceLockStateRef.value.locked && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      await deviceService.checkCurrentDeviceStatus(deviceFingerprint || desktopMetadata?.deviceId || undefined);
    }

    // If web and Turnstile token is empty, try getting response from widget
    if (!isDesktop && !turnstileToken.value && turnstileRef.value) {
      const resp = turnstileRef.value.getResponse();
      if (resp) turnstileToken.value = resp;
    }

    const payload: any = { 
      phone: phone.value, 
      password: password.value, 
      turnstileToken: turnstileToken.value 
    };

    if (isDesktop && desktopMetadata) {
      // Desktop version: explicitly mark as DESKTOP with hardware fingerprint and device metadata
      Object.assign(payload, {
        ...desktopMetadata,
        deviceFingerprint: deviceFingerprint || desktopMetadata.deviceId,
        deviceMetadata: desktopMetadata,
        confirmDeviceTransfer: confirmTransfer,
        forceTransfer: confirmTransfer
      });
    } else {
      // WEB version: explicitly mark as WEB so backend exempts from device enforcing
      // and strictly omit deviceId
      payload.deviceType = 'WEB';
    }

    const res = await api.post('/api/auth/login', payload, { suppressToast: true });

    showConflictModal.value = false;
    conflictDevice.value = null;

    if (res.twoFactorRequired) {
      isLoggingIn.value = false;
      isTransferring.value = false;

      await triggerLoginZoom(loginButtonRef.value, {
        label: 'Two-Factor Required',
        sublabel: 'Enter Authenticator code to continue',
        isTwoFactor: true,
        onMidpoint: () => {
          showTwoFactorStep.value = true;
          pendingTwoFactorToken.value = res.twoFactorToken || '';
          totpCode.value = '';
          error.value = '';
        }
      });
      return;
    }
    
    await processSuccessfulLogin(res);
  } catch (err: any) {
    isLoggingIn.value = false;
    isTransferring.value = false;
    turnstileRef.value?.reset();
    turnstileToken.value = '';

    if (err.status === 409 || err.data?.error === 'DEVICE_CONFLICT') {
      conflictDevice.value = err.data?.currentDevice || null;
      conflictMessage.value = err.data?.message || 'This account is currently active on another device.';
      showConflictModal.value = true;
      return;
    }

    const errCode = String(err.data?.error || err.data?.code || '').toUpperCase();
    if (
      err.status === 423 ||
      errCode === 'DEVICE_LOCKED' ||
      errCode === 'DEVICE_DEACTIVATED' ||
      err.data?.deviceLocked === true ||
      err.data?.locked === true
    ) {
      await setDeviceLockState(true, {
        reason: err.data?.reason || err.data?.deactivationReason,
        message: err.data?.message || err.message || t('devices.lockedCashierBlocked'),
        deactivatedByName: err.data?.deactivatedByName,
        lockedAt: err.data?.deactivatedAt || new Date().toISOString(),
        keepShiftOpen: true
      });
      error.value = err.data?.message || err.message || t('devices.lockedCashierBlocked');
      return;
    }

    const msg = err.data?.message || err.message || t('auth.invalidCredentials');
    if (typeof msg === 'string' && msg.toLowerCase().includes('license')) {
      showLicenseModal.value = true;
    } else {
      error.value = msg;
    }
  } finally {
    isLoggingIn.value = false;
    isTransferring.value = false;
  }
};

const handleTwoFactorSubmit = async (confirmTransfer: boolean = false) => {
  if (!totpCode.value || totpCode.value.trim().length < 6) {
    error.value = 'Please enter your 6-digit verification code';
    return;
  }

  if (confirmTransfer) {
    isTransferring.value = true;
  } else {
    isLoggingIn.value = true;
  }
  error.value = '';

  try {
    const isDesktop = isElectron();
    const deviceFingerprint = await getDeviceFingerprint();
    const desktopMetadata = getDesktopDeviceMetadata(confirmTransfer, deviceFingerprint);

    // If device is locally marked locked and we are online, re-verify live status first
    if (deviceLockStateRef.value.locked && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      await deviceService.checkCurrentDeviceStatus(deviceFingerprint || desktopMetadata?.deviceId || undefined);
    }

    const payload: any = { 
      twoFactorToken: pendingTwoFactorToken.value,
      totpCode: totpCode.value.trim()
    };

    if (isDesktop && desktopMetadata) {
      // Desktop version: explicitly mark as DESKTOP with hardware fingerprint and device metadata
      Object.assign(payload, {
        ...desktopMetadata,
        deviceFingerprint: deviceFingerprint || desktopMetadata.deviceId,
        deviceMetadata: desktopMetadata,
        confirmDeviceTransfer: confirmTransfer,
        forceTransfer: confirmTransfer
      });
    } else {
      // WEB version: explicitly mark as WEB so backend exempts from device enforcing
      // and strictly omit deviceId
      payload.deviceType = 'WEB';
    }

    const res = await api.post('/api/auth/2fa/verify-login', payload, { suppressToast: true });

    showConflictModal.value = false;
    conflictDevice.value = null;

    await processSuccessfulLogin(res);
  } catch (err: any) {
    isLoggingIn.value = false;
    isTransferring.value = false;

    if (err.status === 409 || err.data?.error === 'DEVICE_CONFLICT') {
      conflictDevice.value = err.data?.currentDevice || null;
      conflictMessage.value = err.data?.message || 'This account is currently active on another device.';
      showConflictModal.value = true;
      return;
    }

    const errCode = String(err.data?.error || err.data?.code || '').toUpperCase();
    if (
      err.status === 423 ||
      errCode === 'DEVICE_LOCKED' ||
      errCode === 'DEVICE_DEACTIVATED' ||
      err.data?.deviceLocked === true ||
      err.data?.locked === true
    ) {
      await setDeviceLockState(true, {
        reason: err.data?.reason || err.data?.deactivationReason,
        message: err.data?.message || err.message || t('devices.lockedCashierBlocked'),
        deactivatedByName: err.data?.deactivatedByName,
        lockedAt: err.data?.deactivatedAt || new Date().toISOString(),
        keepShiftOpen: true
      });
      error.value = err.data?.message || err.message || t('devices.lockedCashierBlocked');
      return;
    }

    const msg = err.data?.message || err.message || 'Invalid verification code. Please check your Google Authenticator app.';
    error.value = msg;
  } finally {
    isLoggingIn.value = false;
    isTransferring.value = false;
  }
};

const handleConfirmTransfer = async () => {
  if (!isElectron() && !showTwoFactorStep.value && !turnstileToken.value) {
    if (turnstileRef.value) {
      const resp = turnstileRef.value.getResponse();
      if (resp) turnstileToken.value = resp;
    }
    if (!turnstileToken.value) {
      isTransferring.value = true;
      let waited = 0;
      while (!turnstileToken.value && waited < 2000) {
        await new Promise(r => setTimeout(r, 200));
        waited += 200;
        if (turnstileRef.value) {
          const resp = turnstileRef.value.getResponse();
          if (resp) {
            turnstileToken.value = resp;
            break;
          }
        }
      }
    }
  }

  if (showTwoFactorStep.value) {
    await handleTwoFactorSubmit(true);
  } else {
    await handleSubmit(true);
  }
};

const closeConflictModal = () => {
  showConflictModal.value = false;
  isTransferring.value = false;
};

const cancelTwoFactorStep = () => {
  showTwoFactorStep.value = false;
  pendingTwoFactorToken.value = '';
  totpCode.value = '';
  error.value = '';
  turnstileRef.value?.reset();
  turnstileToken.value = '';
};

const alertForgot = () => {
  showForgotModal.value = true;
  resetStep.value = 'REQUEST';
  resetIdentifier.value = phone.value || '';
  resetMessage.value = '';
  resetError.value = '';
};

const closeForgotModal = () => {
  showForgotModal.value = false;
  resetStep.value = 'REQUEST';
  resetMessage.value = '';
  resetError.value = '';
};

const handleRequestReset = async () => {
  if (!resetIdentifier.value.trim()) {
    resetError.value = 'Please enter your phone number or email';
    return;
  }
  isResetting.value = true;
  resetError.value = '';
  resetMessage.value = '';

  try {
    const res = await api.post('/api/auth/password-reset/request', {
      identifier: resetIdentifier.value.trim(),
      turnstileToken: resetTurnstileToken.value,
    });
    resetMessage.value = res.message || 'Reset code sent if account exists.';
    resetStep.value = 'CONFIRM';
  } catch (err: any) {
    resetTurnstileRef.value?.reset();
    resetTurnstileToken.value = '';
    resetError.value = err.message || 'Failed to request password reset code';
  } finally {
    isResetting.value = false;
  }
};

const handleConfirmReset = async () => {
  if (!resetOtpCode.value || resetOtpCode.value.length < 6) {
    resetError.value = 'Please enter a valid 6-digit code';
    return;
  }
  if (!resetNewPassword.value || resetNewPassword.value.length < 8) {
    resetError.value = 'Password must be at least 8 characters long';
    return;
  }
  if (!/[A-Z]/.test(resetNewPassword.value)) {
    resetError.value = 'Password must contain at least one uppercase letter (A-Z)';
    return;
  }
  if (!/[a-z]/.test(resetNewPassword.value)) {
    resetError.value = 'Password must contain at least one lowercase letter (a-z)';
    return;
  }
  if (!/[0-9]/.test(resetNewPassword.value)) {
    resetError.value = 'Password must contain at least one number (0-9)';
    return;
  }
  if (!/[^a-zA-Z0-9]/.test(resetNewPassword.value)) {
    resetError.value = 'Password must contain at least one special character';
    return;
  }

  isResetting.value = true;
  resetError.value = '';
  resetMessage.value = '';

  try {
    const res = await api.post('/api/auth/password-reset/confirm', {
      token: resetOtpCode.value.trim(),
      newPassword: resetNewPassword.value,
      turnstileToken: confirmTurnstileToken.value,
    });
    alert(res.message || 'Password has been reset successfully! Please sign in.');
    closeForgotModal();
  } catch (err: any) {
    confirmTurnstileRef.value?.reset();
    confirmTurnstileToken.value = '';
    resetError.value = err.message || 'Failed to reset password';
  } finally {
    isResetting.value = false;
  }
};
</script>
