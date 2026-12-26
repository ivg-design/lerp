type ReportDelay = { lastDelay: number }

local function performAction(self: ReportDelay, listenerContext: ListenerContext)
    local event = listenerContext:asReportedEvent()
    if event then self.lastDelay = event.delaySeconds end
end

return function(): ListenerAction<ReportDelay>
    return { lastDelay = 0, performAction = performAction }
end
