param([int]$OwnerId,[int]$X,[int]$Y,[int]$TargetX,[int]$TargetY)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/native-input.ps1"
[QaPointer]::Drag($X,$Y,$TargetX,$TargetY,$OwnerId)
