/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useRef, useEffect } from "react";
import {
  Stepper,
  Step,
  StepLabel,
  Box,
  styled,
  ThemeProvider,
  StepConnector,
  stepConnectorClasses,
  Typography,
} from "@mui/material";
import CustomButton from "../atoms/CustomButton";
import CheckIcon from "@mui/icons-material/Check";
import theme from "../../utils/colorConfig";
import MapWithSelector from "../organisms/MapWithSelector";
import MapWithStalls from "../organisms/MapWithStalls";
import BookingForm from "../organisms/BookingForm";

import ReservationConfirmation from "../organisms/ReservationConfirmation";
import StatCard from "../atoms/StatCard";
import stats from "../../utils/data";
import type { FormData } from "../../utils/types";
import  { paymentApi, steperApi, updateReservation } from "../../services/api";

// ===== Custom Connector (line between steps) =====
const CustomConnector = styled(StepConnector)(() => ({
  [`&.${stepConnectorClasses.alternativeLabel}`]: {
    top: 18,
  },
  [`& .${stepConnectorClasses.line}`]: {
    borderColor: "#e6e6e6",
    borderTopWidth: 3,
    borderRadius: 2,
    transition: "border-color 0.25s ease",
  },
  [`&.${stepConnectorClasses.active} .${stepConnectorClasses.line}`]: {
    borderColor: "#0ea5a4",
  },
  [`&.${stepConnectorClasses.completed} .${stepConnectorClasses.line}`]: {
    borderColor: "#0ea5a4",
  },
}));

// ===== Custom Step Icon (circle + tick) =====
// const StepIconRoot = styled("div")<{ active?: boolean; completed?: boolean }>(
//   ({ active, completed }) => ({
//     backgroundColor: completed || active ? "#14b8a6" : "#d1d5db",
//     color: "#fff",
//     width: 18,
//     height: 18,
//     borderRadius: "50%",
//     display: "flex",
//     alignItems: "center",
//     justifyContent: "center",
//     transition: "all 0.3s ease",
//     fontSize: "12px",
//   })
// );

// ===== Custom Step Icon (circle + tick) =====
const StepIconRoot = styled("div", {
  shouldForwardProp: (prop) => prop !== "active" && prop !== "completed",
})<{ active?: boolean; completed?: boolean }>(({ active, completed }) => ({
  backgroundColor: completed || active ? "#0ea5a4" : "#ffffff",
  color: completed || active ? "#fff" : "#6b7280",
  width: 28,
  height: 28,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "all 0.25s ease",
  fontSize: "14px",
  boxShadow:
    completed || active
      ? "0 4px 10px rgba(14,165,164,0.16)"
      : "0 1px 2px rgba(15,23,42,0.04)",
  border: completed || active ? "none" : "2px solid #eef2f7",
}));

function CustomStepIcon(props: any) {
  const { active, completed, icon } = props;
  return (
    <StepIconRoot active={active} completed={completed}>
      {completed ? (
        <CheckIcon sx={{ fontSize: "14px", color: "#fff" }} />
      ) : (
        <span style={{ fontSize: 13, fontWeight: 700 }}>{icon}</span>
      )}
    </StepIconRoot>
  );
}

// ===== Custom Step Label =====
const CustomStepLabel = styled(StepLabel)(() => ({
  "& .MuiStepLabel-label": {
    marginTop: "6px !important",
    fontSize: "13px",
    fontWeight: 600,
    color: "#6b7280",
    textAlign: "center",
    whiteSpace: "normal",
    lineHeight: 1.2,
    maxWidth: 120,
  },
  "& .MuiStepLabel-label.Mui-active": {
    color: "#0f766e",
    fontWeight: 700,
  },
  "& .MuiStepLabel-label.Mui-completed": {
    color: "#0f766e",
  },
}));

// ===== Custom Stepper =====
const CustomStepper = styled(Stepper)(() => ({
  backgroundColor: "transparent",
  padding: "8px 0",
  "& .MuiStep-root": {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  "@media (max-width: 600px)": {
    padding: "8px 4px",
    "& .MuiStepLabel-label": {
      fontSize: "11px",
      maxWidth: "72px",
    },
  },
}));

// ===== Component =====
const SteperComponent = () => {
  const steps = [
    "Select Hall(s)",
    "Select Stall(s)",
    "Personal/Business Info",
    "Payment Details",
    "Confirmation",
  ];

  const [activeStep, setActiveStep] = useState(() => {
    const saved = localStorage.getItem('activeStep');
    return saved !== null ? parseInt(saved) : 0;
  });

  const [hallId, setHallId] = useState(() => localStorage.getItem('hallId') || '');
  const [reserNo, setReserNo] = useState(() => localStorage.getItem('reserNo') || '');
  
  const [firstStepData, setFirstStepData] = useState(() => {
    const saved = localStorage.getItem('firstStepData');
    return saved ? JSON.parse(saved) : { 'userId': '', 'hallId': '' };
  });

  const [secondStepData, setSecondStepData] = useState(() => {
    const saved = localStorage.getItem('secondStepData');
    return saved ? JSON.parse(saved) : { 'stallIds': [] };
  });

  const [paymentDtail, setPaymentDetail] = useState(() => {
    const saved = localStorage.getItem('paymentDtail');
    return saved ? JSON.parse(saved) : { 'url': '', 'sessionId': '' };
  });

  const [selectedHalls, setSelectedHalls] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('selectedHalls');
    return saved ? JSON.parse(saved) : {};
  });

  const [selectedStalls, setSelectedStalls] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('selectedStalls');
    return saved ? JSON.parse(saved) : {};
  });

  const [selectedHallIds, setSelectedHallIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('selectedHallIds');
    return saved ? JSON.parse(saved) : [];
  });

  const [selectedStallIds, setSelectedStallIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('selectedStallIds');
    return saved ? JSON.parse(saved) : [];
  });

  const [bookingData, setBookingData] = useState<FormData | null>(() => {
    const saved = localStorage.getItem('bookingData');
    return saved && saved !== "null" ? JSON.parse(saved) : null;
  });

  const [isVerifying, setIsVerifying] = useState(false);

  const [reservationId, setReservationId] = useState<string | null>(() => localStorage.getItem('reservationId'));
  const [reservationDate, setReservationDate] = useState<string | null>(() => localStorage.getItem('reservationDate'));
  const [qrCodeDataURL, setQrCodeDataURL] = useState<string | null>(() => localStorage.getItem('qrCodeDataURL'));
  
  const bookingFormRef = useRef<any>(null);
  const [bookingFormValid, setBookingFormValid] = useState<boolean>(false);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('activeStep', activeStep.toString());
    localStorage.setItem('reserNo', reserNo);
    localStorage.setItem('paymentDtail', JSON.stringify(paymentDtail));
    localStorage.setItem('selectedHalls', JSON.stringify(selectedHalls));
    localStorage.setItem('selectedStalls', JSON.stringify(selectedStalls));
    localStorage.setItem('selectedHallIds', JSON.stringify(selectedHallIds));
    localStorage.setItem('selectedStallIds', JSON.stringify(selectedStallIds));
    localStorage.setItem('bookingData', JSON.stringify(bookingData));
    localStorage.setItem('firstStepData', JSON.stringify(firstStepData));
    localStorage.setItem('secondStepData', JSON.stringify(secondStepData));
    localStorage.setItem('hallId', hallId);
    if (reservationId) localStorage.setItem('reservationId', reservationId);
    else localStorage.removeItem('reservationId');
    if (reservationDate) localStorage.setItem('reservationDate', reservationDate);
    else localStorage.removeItem('reservationDate');
    if (qrCodeDataURL) localStorage.setItem('qrCodeDataURL', qrCodeDataURL);
    else localStorage.removeItem('qrCodeDataURL');
  }, [activeStep, reserNo, paymentDtail, selectedHalls, selectedStalls, selectedHallIds, selectedStallIds, bookingData, firstStepData, secondStepData, hallId, reservationId, reservationDate, qrCodeDataURL]);

  // Auto-verify payment on mount/return if sessionId is present and we are at step 3
  useEffect(() => {
    const checkPaymentOnReturn = async () => {
      if (activeStep === 3 && paymentDtail.sessionId && !reservationId) {
        setIsVerifying(true);
        try {
          const checkPayRes = await paymentApi.checkPayment(paymentDtail.sessionId);
          const isPaid = checkPayRes.data?.isPaid || checkPayRes.data?.dataValues?.isPaid;
          if (isPaid) {
            setActiveStep(4);
            // Use the reservation ID from the response if available, otherwise fallback to random
            const id = checkPayRes.data?.dataValues?.id || checkPayRes.data?.id || Math.random().toString(36).slice(2, 14);
            const date = new Date().toLocaleDateString(undefined, {
              month: "long", day: "numeric", year: "numeric",
            });
            setReservationId(id.toString());
            setReservationDate(date);
            if (checkPayRes.data?.qrCodeDataURL) setQrCodeDataURL(checkPayRes.data.qrCodeDataURL);
          } else {
            console.error("Payment not verified on return");
            alert("Payment verification failed. Returning to the beginning.");
            handleReset();
          }
        } catch (error) {
          console.error("Auto-verification error:", error);
        } finally {
          setIsVerifying(false);
        }
      }
    };
    checkPaymentOnReturn();
  }, [activeStep, paymentDtail.sessionId, reservationId]);


 console.log(secondStepData, hallId)




  function toggleHall(id: string, checked: boolean) {
    // Allow only one hall to be selected. Selecting a hall will deselect others.
    if (checked) {
      setSelectedHalls({ [id]: true });
    } else {
      setSelectedHalls({});
    }
  }

  function toggleStall(id: string, checked: boolean) {
    // Allow up to 3 stalls. If trying to select beyond limit, ignore and notify.
    setSelectedStalls((s) => {
      const current = Object.keys(s).filter((k) => s[k]).length;
      if (checked && current >= 3) {
        // Notify user; parent UI can replace with nicer toast
        alert("You can select up to 3 stalls only.");
        return s;
      }
      return { ...s, [id]: checked };
    });
  }

  const handleContinue = async () => {
    console.log("Current activeStep:", activeStep);
    console.log("paymentDtail:", paymentDtail);

    if (activeStep === 0) {
      const ids = Object.keys(selectedHalls).filter((k) => selectedHalls[k]);
      setSelectedHallIds(ids);
      setActiveStep(1);
      const hallData = await steperApi.getReservationById(ids);
      console.log("hall response", hallData);
      setHallId(hallData.hallId.toString());
      setFirstStepData({
        userId: hallData.userId.toString(),
        hallId: hallData.hallId.toString(),
      });
      const addReservation = await steperApi.addReservation(
        hallData.userId.toString(),
        hallData.hallId.toString()
      );
      console.log("add reservation", addReservation);
      setReserNo(addReservation.id);
      return;
    } else if (activeStep === 1) {
      const ids = Object.keys(selectedStalls).filter((k) => selectedStalls[k]);
      setSelectedStallIds(ids);
      setActiveStep(2);
      const response1 = await updateReservation.updateStep1(
        firstStepData,
        reserNo
      );
      console.log("res 1", response1);
      setSecondStepData({
        stallIds: response1.stallIds.toString(),
      });
      return;
    } else if (activeStep === 2) {
      if (bookingFormRef.current?.isValid()) {
        const data = bookingFormRef.current.getData();
        await handleSubmitBooking(data);
        console.log("user data", data);
        setActiveStep(3);
      } else {
        bookingFormRef.current?.validateAndShow();
      }
      return;
    } else if (activeStep === 3) {
      if (paymentDtail.sessionId) {
        console.log("Verifying payment for session:", paymentDtail.sessionId);
        setIsVerifying(true);
        try {
          const checkPayRes = await paymentApi.checkPayment(
            paymentDtail.sessionId
          );
          console.log("check res", checkPayRes);
          const isPaid = checkPayRes.data?.isPaid || checkPayRes.data?.dataValues?.isPaid;
          if (isPaid) {
            console.log("Payment verified successfully. Moving to Step 4.");
            setActiveStep(4);
            const id = checkPayRes.data?.dataValues?.id || checkPayRes.data?.id || Math.random().toString(36).slice(2, 14);
            const date = new Date().toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            });
            setReservationId(id.toString());
            setReservationDate(date);
            if (checkPayRes.data?.qrCodeDataURL) setQrCodeDataURL(checkPayRes.data.qrCodeDataURL);
          } else {
            console.log("Payment not verified yet.");
            alert(
              "Payment verification failed. Returning to the beginning."
            );
            handleReset();
          }
        } catch (error) {
          console.error("Error checking payment:", error);
          alert("Could not verify payment status. Please try again.");
        } finally {
          setIsVerifying(false);
        }
      } else {
        console.log("No sessionId found. Redirecting to payment.");
        await handleSubmitPayment();
      }
      return;
    } else if (activeStep === steps.length - 1) {
      console.log("Finishing flow.");
      handleFinish();
      return;
    }

    // Fallback increment (should not be reached with proper if/else)
    console.warn("Fallback increment reached for activeStep", activeStep);
    setActiveStep((prev) => Math.min(steps.length - 1, prev + 1));
  };

  function handleBack() {
    setActiveStep((prev) => Math.max(0, prev - 1));
  }

  const handleSubmitBooking = async(data: any) => {
    // save booking data and advance to payment step
    setBookingData(data);

    const response3 = await updateReservation.updateStep3(data, reserNo)
    
    console.log('res 3', response3)
  }
  const handleFinish = async () => {
    console.log("Finishing flow.");
    // Optional: verification one last time if desired, but we already did it to reach this step.
    // Based on original code, it was doing a checkPayment call here too.
    try {
      if (paymentDtail.sessionId) {
        await paymentApi.checkPayment(paymentDtail.sessionId);
      }
    } catch (e) {
      console.warn("Final payment check failed, but proceeding to reset.", e);
    }

    handleReset();

    // Redirect or update UI state as needed. 
    // The handleReset already sets activeStep to 0.
    try {
      window.location.href = "http://localhost:5173/dashboard";
    } catch {
      /* ignore */
    }
  };

  const handleReset = () => {
    console.log("Resetting stepper state.");
    // Clear localStorage
    localStorage.removeItem("activeStep");
    localStorage.removeItem("reserNo");
    localStorage.removeItem("paymentDtail");
    localStorage.removeItem("selectedHalls");
    localStorage.removeItem("selectedStalls");
    localStorage.removeItem("selectedHallIds");
    localStorage.removeItem("selectedStallIds");
    localStorage.removeItem("bookingData");
    localStorage.removeItem("firstStepData");
    localStorage.removeItem("secondStepData");
    localStorage.removeItem("hallId");
    localStorage.removeItem("reservationId");
    localStorage.removeItem("reservationDate");
    localStorage.removeItem("qrCodeDataURL");

    // Clear state
    setSelectedHalls({});
    setSelectedStalls({});
    setSelectedHallIds([]);
    setSelectedStallIds([]);
    setBookingData(null);
    setReservationId(null);
    setReservationDate(null);
    setQrCodeDataURL(null);
    setBookingFormValid(false);
    setActiveStep(0);
    setPaymentDetail({ url: "", sessionId: "" });
  };

  const handleSubmitPayment = async() => {

    console.log('ruuuun', reserNo)
    const response = await paymentApi.payForReservation(reserNo, 150)
    console.log('pay', response);
    setPaymentDetail({
      'url':response.data.transaction.sessionUrl,
      'sessionId':response.data.transaction.sessionId
    })

    window.location.href = response.data.transaction.sessionUrl;
  }

  // compute whether the `Continue` button should be enabled for current step
  const selectedHallCount = Object.keys(selectedHalls).filter((k) =>
    Boolean(selectedHalls[k])
  ).length;
  const selectedStallCount = Object.keys(selectedStalls).filter((k) =>
    Boolean(selectedStalls[k])
  ).length;

  let canContinue = true;
  if (activeStep === 0) {
    // require exactly one hall selected to proceed
    canContinue = selectedHallCount === 1;
  } else if (activeStep === 1) {
    // require 1..3 stalls selected
    canContinue = selectedStallCount >= 1 && selectedStallCount <= 3;
  } else if (activeStep === 2) {
    // require booking form to be valid before enabling Continue
    canContinue = bookingFormValid;
  } else if (activeStep === 3) {
    // require payment form valid before enabling Continue
    canContinue = true;
  } else if (activeStep === steps.length - 1) {
    // final step: enable Finish (Continue becomes Finish)
    canContinue = true;
  } else {
    canContinue = activeStep < steps.length - 1;
  }

  return (
    <ThemeProvider theme={theme}>
      <Box
        sx={{
          width: "100%",
          height: "100%",
          backgroundColor: "#DACDC9",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          py: 2,
          position: "relative",
        }}
      >
        {/* Stepper */}
        <Box
          sx={{
            width: { xs: "95%", sm: "85%", md: "70%" },
            mb: 3,
            // keep the stepper pinned to the top of the viewport
            position: "sticky",
            top: 0,
            zIndex: 1200,
            // ensure sticky area has same background so it appears seamless
            backgroundColor: "#DACDC9",
            // small horizontal padding on very small screens
            px: { xs: 2, sm: 0 },
          }}
        >
          <CustomStepper
            activeStep={activeStep}
            alternativeLabel
            connector={<CustomConnector />}
          >
            {steps.map((label, index) => (
              <Step key={index} completed={index < activeStep}>
                <CustomStepLabel StepIconComponent={CustomStepIcon}>
                  {label}
                </CustomStepLabel>
              </Step>
            ))}
          </CustomStepper>
        </Box>

        {/* Stat cards row (visible only on the first step: Select Hall(s)) */}
        {activeStep === 0 && (
          <Box
            sx={{
              width: { xs: "95%", sm: "85%", md: "70%" },
              display: "flex",
              gap: 5,
              justifyContent: "center",
              mb: 3,
            }}
          >
            <StatCard title="Total Halls" value={stats.totalStalls} />
            <StatCard title="Available Stalls" value={stats.availableStalls} />
            <StatCard title="Reserved Stalls" value={stats.reservedStalls} />
          </Box>
        )}

        {/* Render the booking stepper content (controlled by this component) */}
        <Box
          sx={{
            width: { xs: "95%", sm: "85%", md: "70%" },
            mt: 0,
            // let the content area scroll while header remains sticky
            flex: 1,
            overflowY: "auto",
            pb: 12,
          }}
        >
          {activeStep === 0 && (
            <MapWithSelector selected={selectedHalls} onToggle={toggleHall} />
          )}

          {activeStep === 1 && (
            <MapWithStalls
              selectedHallIds={selectedHallIds}
              selected={selectedStalls}
              onToggle={toggleStall}
            />
          )}

          {activeStep === 2 && (
            <BookingForm
              ref={bookingFormRef}
              onValidityChange={setBookingFormValid}
            />
          )}

          {activeStep === 3 && (
            <Box sx={{ textAlign: 'center', mt: 4 }}>
              <Typography variant="h5" gutterBottom>Payment Amount: 150 LKR</Typography>
              {isVerifying ? (
                <Typography sx={{ color: '#0ea5a4', fontWeight: 700 }}>Verifying your payment... Please wait.</Typography>
              ) : (
                <Typography>Please click "Continue" to proceed to payment.</Typography>
              )}
            </Box>
          )}

          {activeStep === 4 &&
            reservationId &&
            reservationDate &&
            bookingData && (
              <ReservationConfirmation
                booking={bookingData}
                selectedHallIds={selectedHallIds}
                selectedStallIds={selectedStallIds}
                reservationId={reservationId}
                reservationDate={reservationDate}
                qrCodeDataURL={qrCodeDataURL || undefined}
              />
            )}
        </Box>

        {/* Fixed Bottom Buttons */}
        <Box
          sx={{
            position: "fixed",
            bottom: 24,
            right: { xs: "50%", sm: 32 },
            transform: { xs: "translateX(50%)", sm: "none" },
            display: "flex",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          {activeStep > 0 && activeStep < steps.length - 1 && (
            <CustomButton
              onClick={handleBack}
              color="#000"
              textColor="#fff"
              style={{ padding: "0 24px" }}
            >
              ← Back
            </CustomButton>
          )}
          <CustomButton
            onClick={() => handleContinue()}
            disabled={!canContinue || isVerifying}
            color="#000"
            textColor="#fff"
            style={{ padding: "0 24px" }}
          >
            {isVerifying ? "Verifying..." : (activeStep === steps.length - 1 ? "Finish" : "Continue →")}
          </CustomButton>
        </Box>
      </Box>
    </ThemeProvider>
  );
};

export default SteperComponent;
