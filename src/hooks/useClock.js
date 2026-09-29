import { useState, useEffect } from 'react'

/**
 * Custom hook to generate a live ticking clock string
 * Formatted as "UTC+7 HH:MM:SS" for command centers
 */
export function useClock(timeZoneOffsetHours = 7) {
  const [timeString, setTimeString] = useState('')

  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      // Adjust to specified timezone (UTC+7 for Vietnam/Hanoi)
      const utcTime = now.getTime() + now.getTimezoneOffset() * 60000
      const targetTime = new Date(utcTime + 3600000 * timeZoneOffsetHours)

      const hours = String(targetTime.getHours()).padStart(2, '0')
      const minutes = String(targetTime.getMinutes()).padStart(2, '0')
      const seconds = String(targetTime.getSeconds()).padStart(2, '0')

      setTimeString(`UTC+7 ${hours}:${minutes}:${seconds}`)
    }

    updateTime()
    const timerId = setInterval(updateTime, 1000)

    return () => clearInterval(timerId)
  }, [timeZoneOffsetHours])

  return timeString
}

export default useClock
