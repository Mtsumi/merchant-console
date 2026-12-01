// @ts-nocheck
/* eslint-disable */
"use client";

import React from "react";
import Logic from "../lib/logic";
import Markup from "./markup";
import BusinessProfileSetup from "./BusinessProfileSetup";
import SettlementModal from "./SettlementModal";
import TurnstileWidget from "./TurnstileWidget";
import { isTurnstileConfigured } from "../lib/turnstile";

// The design's data-props defaults (from the .dc.html <script data-props>):
const PROPS = {
  startScreen: "auth",
  defaultView: "overview",
  environment: "sandbox",
  liveApproved: true,
  theme: "light",
  showQuickstart: true,
};

/* Subclass rather than patching Logic.prototype.render: on a hot update Turbopack
   can re-evaluate lib/logic.js (yielding a fresh class) without re-running this
   module, leaving the new class with no render — which React reports as
   "No `render` method found on the Component instance". */
class ConsoleView extends Logic {
  render() {
    if (this.state.screen === "console" && this.state.profileSetupRequired) {
      return <BusinessProfileSetup
        busy={this.state.profileSetupBusy}
        error={this.state.profileSetupError}
        onCreate={(profile) => this.epCreateBusinessProfile(profile)}
      />;
    }
    const s = this.state;
    const settleOpen = s.modal === "settle";
    const draft = s.settleDraft || {};
    const sw = s.realStablecoinWallet || {};
    const nets = (sw.allowed_networks && sw.allowed_networks.length)
      ? sw.allowed_networks
      : ["base", "polygon", "stellar", "arbitrum", "scroll", "evm"];
    const v = this.renderVals();
    const showTurnstile = s.screen === "auth"
      && s.authPhase === "form"
      && (s.authMode === "login" || s.authStep === 1)
      && isTurnstileConfigured();
    if (showTurnstile) {
      v.authTurnstileSlot = (
        <TurnstileWidget
          key={s.authTurnstileKey || 0}
          onToken={(token) => this.setState({ authTurnstileToken: token, authError: "" })}
        />
      );
    } else {
      v.authTurnstileSlot = null;
    }
    return (
      <>
        <Markup v={v} />
        <SettlementModal
          open={settleOpen}
          editing={!!s.settleEditing}
          address={draft.wallet_address != null ? draft.wallet_address : (sw.address || sw.wallet_address || "")}
          network={draft.network || sw.network || "base"}
          networks={nets}
          busy={!!s.settleBusy}
          error={s.settleError || ""}
          onClose={() => this.setState({ modal: null, settleEditing: false, settleBusy: false, settleError: "" })}
          onSave={(payload) => this.epSaveSettlement(payload)}
        />
      </>
    );
  }
}

export default function Console(props) {
  return <ConsoleView {...PROPS} {...props} />;
}
