import { ORDER_STATUS, ORDER_STATUS_LABELS } from '../config/constants.js'

const STATUS_RANK = {
  [ORDER_STATUS.WAITING_PAYMENT]: 0,
  [ORDER_STATUS.PROCESSING]: 1,
  [ORDER_STATUS.PACKED]: 2,
  [ORDER_STATUS.SHIPPED]: 3,
  [ORDER_STATUS.COMPLETED]: 4,
  [ORDER_STATUS.CANCELLED]: 5,
}

export const FINAL_ORDER_STATUSES = [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED]

export const FULFILLMENT_SEQUENCE = [
  ORDER_STATUS.WAITING_PAYMENT,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.PACKED,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.COMPLETED,
]

/**
 * Returns skipped intermediate statuses strictly between currentStatus and targetStatus.
 * Example: PROCESSING -> COMPLETED returns [PACKED, SHIPPED]
 */
export const getSkippedStatuses = (currentStatus, targetStatus) => {
  if (targetStatus === ORDER_STATUS.CANCELLED) return []
  const curIdx = FULFILLMENT_SEQUENCE.indexOf(currentStatus)
  const tgtIdx = FULFILLMENT_SEQUENCE.indexOf(targetStatus)
  if (curIdx === -1 || tgtIdx === -1 || tgtIdx <= curIdx + 1) return []
  return FULFILLMENT_SEQUENCE.slice(curIdx + 1, tgtIdx)
}

export const DEFAULT_PROOF_NOTE = 'Diterima Oleh Yang Bersangkutan'

/**
 * Validates whether an order can transition from currentStatus -> targetStatus.
 * Prevents duplicate statuses, backward transitions, and changes after COMPLETED/CANCELLED.
 */
export const validateOrderTransition = (currentStatus, targetStatus) => {
  if (!Object.values(ORDER_STATUS).includes(targetStatus)) {
    return { valid: false, message: 'Status pesanan tidak valid.' }
  }

  const currentLabel = ORDER_STATUS_LABELS[currentStatus] || currentStatus
  const targetLabel = ORDER_STATUS_LABELS[targetStatus] || targetStatus

  if (currentStatus === ORDER_STATUS.COMPLETED) {
    return {
      valid: false,
      message: `Pesanan sudah berstatus Selesai dan tidak dapat diubah lagi.`,
    }
  }

  if (currentStatus === ORDER_STATUS.CANCELLED) {
    return {
      valid: false,
      message: `Pesanan sudah berstatus Dibatalkan dan tidak dapat diubah lagi.`,
    }
  }

  if (currentStatus === targetStatus) {
    return {
      valid: false,
      message: `Pesanan sudah berstatus ${currentLabel}. Tidak perlu diperbarui ulang.`,
    }
  }

  // Allow cancelling any non-final order
  if (targetStatus === ORDER_STATUS.CANCELLED) {
    return { valid: true }
  }

  // Prevent moving backwards in the fulfillment flow
  const curRank = STATUS_RANK[currentStatus] ?? -1
  const tgtRank = STATUS_RANK[targetStatus] ?? -1
  if (tgtRank < curRank) {
    return {
      valid: false,
      message: `Tidak dapat mengubah status mundur dari "${currentLabel}" ke "${targetLabel}".`,
    }
  }

  return { valid: true }
}
