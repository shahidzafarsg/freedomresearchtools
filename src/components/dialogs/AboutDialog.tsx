import { APP_VERSION, openLink } from '../../lib/native'
import { useStore } from '../../store'
import Logo from '../Logo'
import Modal from './Modal'

export default function AboutDialog() {
  const close = () => useStore.getState().setDialog('aboutOpen', false)
  return (
    <Modal title="About FreedomResearchTools" onClose={close} footer={<button type="button" className="btn-primary ml-auto" onClick={close}>OK</button>}>
      <div className="flex flex-col items-center px-8 py-7 text-center">
        <Logo size={76} />
        <h2 className="mt-4 text-[20px] font-semibold text-slate-900 dark:text-white">FreedomResearchTools</h2>
        <p className="text-[13px] text-slate-500">Version {APP_VERSION}</p>
        <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
          PRISMA flow diagrams and research Gantt charts for students and researchers, with guided wizards, many designs and themes, and 4K image export.
        </p>
        <p className="mt-5 text-[13px] text-slate-600 dark:text-slate-400">Developed by <b className="font-semibold text-slate-900 dark:text-white">Shahid Zafar</b>, Multimedia University, Malaysia</p>
        <p className="mt-2 text-[13px] font-medium">Copyright © 2026 Shahid Zafar (freedomsoft.uk)</p>
        <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-slate-500">
          Licensed under the PolyForm Strict License 1.0.0. Free for non-commercial use. Selling, commercial use, redistribution and modified versions are not permitted without written permission.
        </p>
        <button type="button" className="mt-4 text-[13px] font-medium text-brand-600 hover:underline" onClick={() => openLink('https://freedomsoft.uk')}>
          freedomsoft.uk
        </button>
      </div>
    </Modal>
  )
}
