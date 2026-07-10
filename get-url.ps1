Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$auto = New-Object -ComObject UIAutomationClient.CUIAutomation
$root = $auto.GetRootElement()

$cond = $auto.CreatePropertyCondition([UIAutomationClient.UIA_PropertyIds]::UIA_NamePropertyId, "Address and search bar")
$elm = $root.FindFirst([UIAutomationClient.TreeScope]::TreeScope_Descendants, $cond)

if ($elm) {
    Write-Output $elm.CurrentValue
} else {
    Write-Output ""
}
