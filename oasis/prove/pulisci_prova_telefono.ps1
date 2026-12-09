#Requires -RunAsAdministrator
# PULIZIA DELLA PROVA OASIS DEMO SUL TELEFONO. Da eseguire come amministratore solo se
# avvia_prova_telefono.ps1 è stato chiuso con la X (in quel caso la sua pulizia non è partita).
# Toglie SOLO la regola con questo nome esatto, ferma il server della prova se è ancora acceso
# e controlla che la porta 8642 non sia in ascolto sulla rete. Nient'altro.
$Nome  = 'OASIS DEMO prova smartphone (temporanea)'
$Porta = 8642

if (Get-NetFirewallRule -DisplayName $Nome -ErrorAction SilentlyContinue) {
  Remove-NetFirewallRule -DisplayName $Nome
  Write-Host 'Regola temporanea tolta.' -ForegroundColor Green
} else { Write-Host 'Nessuna regola della prova presente.' -ForegroundColor Green }

# server della prova ancora acceso? Solo un python che esegue server_prova_lan.py e ascolta sulla porta 8642
foreach ($c in @(Get-NetTCPConnection -LocalPort $Porta -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalAddress -ne '127.0.0.1' })) {
  $p = Get-CimInstance Win32_Process -Filter "ProcessId = $($c.OwningProcess)"
  if ($p -and $p.CommandLine -like '*server_prova_lan.py*') {
    Stop-Process -Id $c.OwningProcess -Confirm:$false
    Write-Host "Server della prova fermato (processo $($c.OwningProcess))." -ForegroundColor Green
  } else { Write-Host "La porta $Porta è usata da un altro programma (processo $($c.OwningProcess)): non lo tocco." -ForegroundColor Yellow }
}

Start-Sleep -Milliseconds 500
$resta  = Get-NetFirewallRule -DisplayName $Nome -ErrorAction SilentlyContinue
$aperta = Get-NetTCPConnection -LocalPort $Porta -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalAddress -ne '127.0.0.1' }
if ($resta -or $aperta) { Write-Host 'ATTENZIONE: qualcosa è ancora attivo, vedi sopra.' -ForegroundColor Red }
else { Write-Host "Verifica finale: nessuna regola della prova, porta $Porta non in ascolto sulla rete." -ForegroundColor Green }
